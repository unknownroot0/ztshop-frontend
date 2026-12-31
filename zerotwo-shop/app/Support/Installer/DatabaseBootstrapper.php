<?php

namespace App\Support\Installer;

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use PDO;
use Throwable;

/**
 * WordPress-style zero-touch database bootstrap.
 *
 * On the first successful connection to the database configured in .env the
 * bootstrapper creates every table, relationship and index from the Laravel
 * migrations and seeds the default data (RBAC accounts, categories, catalog,
 * limits, coupons, banners, shipping zones, reviews) — no manual
 * `migrate`/`db:seed`, no SQL imports. Every later connection detects the
 * existing installation (migrations + users tables present) and preserves
 * all data untouched; only genuinely pending (additive) migrations are
 * applied.
 *
 * Entry points:
 *   - App\Http\Middleware\EnsureDatabaseInstalled (runs on every request)
 *   - `php artisan db:auto-init` (explicit run, `--status` for a report)
 *
 * Nothing here writes raw SQL: schema changes always go through the
 * migrations (which the portability audit keeps dialect-neutral), and the
 * only direct PDO use is the WordPress-style CREATE DATABASE attempt, which
 * is inherently driver-specific by nature.
 */
class DatabaseBootstrapper
{
    /** Per-process guard — after the first pass, ensure() returns instantly. */
    protected static bool $ensured = false;

    /** @var list<string> human-readable actions performed in this process */
    protected static array $actions = [];

    /** Last raw artisan output (migrate/seed) — surfaced on the error page. */
    protected static string $lastOutput = '';

    public static function ensured(): bool
    {
        return static::$ensured;
    }

    /** @return list<string> */
    public static function actions(): array
    {
        return static::$actions;
    }

    public static function lastOutput(): string
    {
        return static::$lastOutput;
    }

    /**
     * Make sure the configured database is reachable and installed. Safe to
     * call on every request — once ensured it returns immediately; before
     * that it costs a couple of cheap metadata queries.
     */
    public static function ensure(): void
    {
        if (static::$ensured) {
            return;
        }

        if (! config('installer.enabled', true) || app()->runningUnitTests()) {
            static::$ensured = true;
            return;
        }

        $connection = (string) config('database.default');
        $driver = (string) config("database.connections.{$connection}.driver");

        if ($driver === 'sqlite') {
            static::ensureSqliteFile($connection);
        }

        static::reachDatabase($connection, $driver);

        $state = static::status();

        if ($state['installed'] && $state['pending'] === 0 && $state['users'] > 0) {
            static::note("existing installation detected on '{$connection}' — all data preserved");
            static::$ensured = true;
            return;
        }

        // Single-flight: serialize concurrent workers through a file lock so
        // the first request burst cannot double-migrate the database.
        $lock = static::acquireLock();
        if ($lock === null) {
            $state = static::status();
            if ($state['installed'] && $state['users'] > 0) {
                static::$ensured = true;
                return;
            }
            throw new InstallationFailedException(
                'Another process is initializing the database and did not finish within '
                .(int) config('installer.lock_timeout', 30).' seconds. Reload this page in a moment.'
            );
        }

        try {
            $state = static::status();

            if (! $state['installed'] || $state['pending'] > 0) {
                static::runMigrate($connection);
            }

            // Seed only when the store is empty — never overwrite existing data.
            if (static::userCount() === 0) {
                static::runSeed($connection);
            } else {
                static::note('users table not empty — default data seeding skipped, existing data preserved');
            }
        } finally {
            flock($lock, LOCK_UN);
            fclose($lock);
        }

        static::$ensured = true;
    }

    /**
     * Snapshot of the installation state — drives `db:auto-init --status`
     * and the early-return decision inside ensure().
     */
    public static function status(): array
    {
        $connection = (string) config('database.default');
        $config = (array) config("database.connections.{$connection}", []);

        $state = [
            'connection' => $connection,
            'driver' => $config['driver'] ?? '?',
            'database' => $config['database'] ?? '?',
            'reachable' => false,
            'migrations_table' => false,
            'users_table' => false,
            'ran' => 0,
            'pending' => null,
            'users' => null,
            'installed' => false,
        ];

        try {
            DB::connection($connection)->getPdo();
        } catch (Throwable) {
            return $state;
        }
        $state['reachable'] = true;

        $state['migrations_table'] = Schema::hasTable('migrations');
        $state['users_table'] = Schema::hasTable('users');

        if ($state['migrations_table']) {
            $ran = (array) app('migration.repository')->getRan();
            $state['ran'] = count($ran);
            $state['pending'] = static::pendingCount($ran);
        }

        if ($state['users_table']) {
            $state['users'] = (int) DB::table('users')->count();
        }

        $state['installed'] = $state['migrations_table'] && $state['users_table'];

        return $state;
    }

    /**
     * Open the configured connection, throwing a clear operator-facing
     * exception when impossible. If the target database itself does not
     * exist yet, a WordPress-style creation attempt runs first.
     */
    protected static function reachDatabase(string $connection, string $driver): void
    {
        try {
            DB::connection($connection)->getPdo();
            return;
        } catch (Throwable $original) {
            if (config('installer.auto_create_database', true)
                && static::attemptCreateDatabase($connection, $driver)) {
                try {
                    DB::purge($connection);
                    DB::connection($connection)->getPdo();
                    return;
                } catch (Throwable) {
                    // fall through to the operator-facing error below
                }
            }

            throw DatabaseUnavailableException::forConnection($connection, $driver, $original);
        }
    }

    /**
     * WordPress wp-admin behaviour: create the database from the .env
     * credentials when the server is reachable but the target database is
     * missing. MySQL/MariaDB supports CREATE DATABASE IF NOT EXISTS; on
     * PostgreSQL the existence check runs against the maintenance database
     * "postgres" first. Returns false whenever creation is impossible
     * (unreachable server, insufficient privileges, exotic database name) —
     * the original connection error is then surfaced unchanged.
     */
    protected static function attemptCreateDatabase(string $connection, string $driver): bool
    {
        if (! in_array($driver, ['mysql', 'mariadb', 'pgsql'], true)) {
            return false; // sqlite files are created by ensureSqliteFile()
        }

        $config = (array) config("database.connections.{$connection}", []);
        $database = (string) ($config['database'] ?? '');

        // Identifiers cannot be parameterized — refuse anything unusual.
        if (! preg_match('/^[A-Za-z0-9_]{1,63}$/', $database)) {
            static::note("refusing to auto-create database '{$database}' — unusual name");
            return false;
        }

        try {
            if ($driver === 'pgsql') {
                $dsn = sprintf(
                    'pgsql:host=%s;port=%s;dbname=postgres',
                    $config['host'] ?? '127.0.0.1',
                    $config['port'] ?? 5432
                );
                if (! empty($config['sslmode'])) {
                    $dsn .= ';sslmode='.$config['sslmode'];
                }

                $pdo = static::rawPdo($dsn, (string) ($config['username'] ?? ''), (string) ($config['password'] ?? ''));
                $check = $pdo->prepare('select count(*) from pg_database where datname = ?');
                $check->execute([$database]);

                if ((int) $check->fetchColumn() === 0) {
                    $pdo->exec('create database "'.$database.'"');
                    static::note("created PostgreSQL database '{$database}'");
                }
                $pdo = null;

                return true; // database exists (or was just created) — retry the real connection
            }

            $dsn = sprintf(
                'mysql:host=%s;port=%s;charset=utf8mb4',
                $config['host'] ?? '127.0.0.1',
                $config['port'] ?? 3306
            );

            $pdo = static::rawPdo($dsn, (string) ($config['username'] ?? ''), (string) ($config['password'] ?? ''));
            $pdo->exec("create database if not exists `{$database}` character set utf8mb4 collate utf8mb4_unicode_ci");
            static::note("ensured MySQL/MariaDB database '{$database}' exists");
            $pdo = null;

            return true;
        } catch (Throwable $e) {
            static::note('database auto-creation attempt failed: '.$e->getMessage());

            return false;
        }
    }

    /** Short-lived PDO for the pre-connection creation attempt. */
    protected static function rawPdo(string $dsn, string $username, string $password): PDO
    {
        return new PDO($dsn, $username, $password, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_TIMEOUT => 5,
        ]);
    }

    /**
     * The sqlite connector refuses to open a missing file — create it (and
     * its directory) exactly like the provisioning runbooks do.
     */
    protected static function ensureSqliteFile(string $connection): void
    {
        $path = (string) config("database.connections.{$connection}.database", '');

        if ($path === '' || $path === ':memory:') {
            return;
        }

        $directory = dirname($path);
        if (! is_dir($directory)) {
            mkdir($directory, 0755, true);
        }

        if (! file_exists($path)) {
            touch($path);
            static::note("created sqlite database file '{$path}'");
        }
    }

    /** Apply pending migrations (additive by project convention). */
    protected static function runMigrate(string $connection): void
    {
        try {
            Artisan::call('migrate', ['--force' => true]);
            static::$lastOutput = trim(Artisan::output());
            static::note("migrations applied on '{$connection}'");
            Log::info('[installer] migrations applied', ['connection' => $connection]);
        } catch (Throwable $e) {
            static::$lastOutput = trim(Artisan::output());
            throw new InstallationFailedException(
                'Running the database migrations failed: '.$e->getMessage(),
                0,
                $e
            );
        }
    }

    /** Seed the default data (RBAC accounts, categories, catalog, limits…). */
    protected static function runSeed(string $connection): void
    {
        try {
            Artisan::call('db:seed', ['--force' => true]);
            static::$lastOutput = trim(Artisan::output());
            static::note("default data seeded on '{$connection}'");
            Log::info('[installer] default data seeded', ['connection' => $connection]);
        } catch (Throwable $e) {
            static::$lastOutput = trim(Artisan::output());
            throw new InstallationFailedException(
                'Seeding the default data failed: '.$e->getMessage(),
                0,
                $e
            );
        }
    }

    /** Count of migration files that have not run yet on this connection. */
    protected static function pendingCount(array $ran): int
    {
        $migrator = app('migrator');
        $paths = $migrator->paths() ?: [database_path('migrations')];
        $files = array_keys($migrator->getMigrationFiles($paths));

        return count(array_diff($files, $ran));
    }

    protected static function userCount(): int
    {
        return Schema::hasTable('users') ? (int) DB::table('users')->count() : 0;
    }

    /**
     * Blocking-with-timeout exclusive file lock so parallel FPM workers /
     * request bursts install the database exactly once.
     *
     * @return resource|null the locked stream, or null on timeout
     */
    protected static function acquireLock()
    {
        $path = storage_path('framework/installer.lock');
        $directory = dirname($path);
        if (! is_dir($directory)) {
            mkdir($directory, 0775, true);
        }

        $handle = fopen($path, 'c');
        $deadline = microtime(true) + (float) config('installer.lock_timeout', 30);

        while (true) {
            if (flock($handle, LOCK_EX | LOCK_NB)) {
                return $handle;
            }
            if (microtime(true) >= $deadline) {
                fclose($handle);
                return null;
            }
            usleep(250000);
        }
    }

    protected static function note(string $message): void
    {
        static::$actions[] = $message;
        Log::info('[installer] '.$message);
    }
}
