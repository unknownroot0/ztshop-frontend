<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;

/**
 * Phase 5 — REAL database backups, replacing the simulated SSH/SFTP/FTP
 * backup console that used to live in the admin panel.
 *
 * sqlite   → the database file is copied verbatim (no external tools needed).
 * mysql    → `mysqldump` when the binary exists on the host.
 * pgsql    → `pg_dump` when the binary exists on the host.
 * mariadb  → same as mysql.
 *
 * Archives land in storage/app/backups as zt-backup-<stamp>.<ext> and the
 * newest N (--keep, default 10) are retained after every run. Backups are a
 * CLI/hosting-panel concern — there is intentionally no admin UI for them.
 */
class DbBackupCommand extends Command
{
    protected $signature = 'db:backup
                            {--list : List existing backup archives}
                            {--keep=10 : Number of archives to retain after a successful run}';

    protected $description = 'Create a real backup of the configured database (or list existing archives)';

    public function handle(): int
    {
        $dir = storage_path('app/backups');
        if (!is_dir($dir)) {
            mkdir($dir, 0775, true);
        }

        if ($this->option('list')) {
            return $this->listArchives($dir);
        }

        $connection = config('database.default');
        $driver = config("database.connections.{$connection}.driver");
        $stamp = now()->format('Ymd-His');

        try {
            [$path, $size] = match ($driver) {
                'sqlite' => $this->backupSqlite($dir, $stamp),
                'mysql', 'mariadb' => $this->backupMysql($dir, $stamp, $connection),
                'pgsql' => $this->backupPgsql($dir, $stamp, $connection),
                default => throw new \RuntimeException("Unsupported driver [{$driver}] — add a backup strategy for it first."),
            };
        } catch (\Throwable $e) {
            $this->error("Backup FAILED: {$e->getMessage()}");
            return self::FAILURE;
        }

        $this->info("Backup created: {$path} (" . number_format($size / 1024, 1) . " KB)");
        $this->prune($dir, max(1, (int) $this->option('keep')));

        return self::SUCCESS;
    }

    private function backupSqlite(string $dir, string $stamp): array
    {
        $source = config('database.connections.sqlite.database');
        if (!is_file($source)) {
            throw new \RuntimeException("sqlite database file [{$source}] does not exist yet — nothing to back up.");
        }
        $target = "{$dir}/zt-backup-{$stamp}.sqlite";
        // Use PHP copy (atomic enough for the demo file sizes); verify afterwards.
        if (!copy($source, $target)) {
            throw new \RuntimeException("could not copy [{$source}] to [{$target}].");
        }
        return [$target, filesize($target)];
    }

    private function backupMysql(string $dir, string $stamp, string $connection): array
    {
        if (!($binary = $this->findBinary(['mysqldump', 'mariadb-dump']))) {
            throw new \RuntimeException('no mysqldump/mariadb-dump binary found on this host — use the hosting panel backup tool or install the client.');
        }
        $target = "{$dir}/zt-backup-{$stamp}.sql";
        $cmd = sprintf(
            '%s --host=%s --port=%s --user=%s %s %s > %s',
            escapeshellarg($binary),
            escapeshellarg(config("database.connections.{$connection}.host")),
            escapeshellarg((string) config("database.connections.{$connection}.port")),
            escapeshellarg(config("database.connections.{$connection}.username")),
            '--password=' . escapeshellarg((string) config("database.connections.{$connection}.password")),
            escapeshellarg(config("database.connections.{$connection}.database")),
            escapeshellarg($target),
        );
        $exit = 0;
        passthru($cmd, $exit);
        if ($exit !== 0 || !is_file($target)) {
            throw new \RuntimeException('mysqldump exited with code ' . $exit);
        }
        return [$target, filesize($target)];
    }

    private function backupPgsql(string $dir, string $stamp, string $connection): array
    {
        if (!($binary = $this->findBinary(['pg_dump']))) {
            throw new \RuntimeException('no pg_dump binary found on this host — use the hosting provider backup tool or install the client.');
        }
        $target = "{$dir}/zt-backup-{$stamp}.sql";
        $cmd = sprintf(
            'PGPASSWORD=%s %s --host=%s --port=%s --username=%s --format=plain --file=%s %s',
            escapeshellarg((string) config("database.connections.{$connection}.password")),
            escapeshellarg($binary),
            escapeshellarg(config("database.connections.{$connection}.host")),
            escapeshellarg((string) config("database.connections.{$connection}.port")),
            escapeshellarg(config("database.connections.{$connection}.username")),
            escapeshellarg($target),
            escapeshellarg(config("database.connections.{$connection}.database")),
        );
        $exit = 0;
        passthru($cmd, $exit);
        if ($exit !== 0 || !is_file($target)) {
            throw new \RuntimeException('pg_dump exited with code ' . $exit);
        }
        return [$target, filesize($target)];
    }

    private function findBinary(array $names): ?string
    {
        foreach ($names as $name) {
            foreach (['/usr/bin', '/usr/local/bin', '/usr/local/mysql/bin'] as $dir) {
                if (is_executable("{$dir}/{$name}")) {
                    return "{$dir}/{$name}";
                }
            }
        }
        return null;
    }

    private function listArchives(string $dir): int
    {
        $files = glob("{$dir}/zt-backup-*") ?: [];
        if ($files === []) {
            $this->info('No backups yet — run php artisan db:backup to create the first one.');
            return self::SUCCESS;
        }
        rsort($files);
        $rows = array_map(fn ($f) => [
            basename($f),
            number_format(filesize($f) / 1024, 1) . ' KB',
            date('Y-m-d H:i', (int) filemtime($f)),
        ], $files);
        $this->table(['Archive', 'Size', 'Created'], $rows);

        return self::SUCCESS;
    }

    private function prune(string $dir, int $keep): void
    {
        $files = glob("{$dir}/zt-backup-*") ?: [];
        if (count($files) <= $keep) {
            return;
        }
        rsort($files);
        foreach (array_slice($files, $keep) as $old) {
            @unlink($old);
        }
        $this->info('Pruned old archives — keeping the newest ' . $keep . '.');
    }
}
