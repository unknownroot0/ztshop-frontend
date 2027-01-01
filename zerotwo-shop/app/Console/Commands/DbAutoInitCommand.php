<?php

namespace App\Console\Commands;

use App\Support\Installer\DatabaseBootstrapper;
use App\Support\Installer\DatabaseUnavailableException;
use App\Support\Installer\InstallationFailedException;
use Illuminate\Console\Command;
use Throwable;

/**
 * Explicit entry point for the zero-touch database bootstrap. Not normally
 * needed — the EnsureDatabaseInstalled middleware installs automatically on
 * the first successful web request — but handy for CI, provisioning scripts
 * and headless deployments. `--status` only reports, changing nothing.
 */
class DbAutoInitCommand extends Command
{
    protected $signature = 'db:auto-init
                            {--status : Report the current installation state without changing anything}';

    protected $description = 'Zero-touch database bootstrap — create tables, relationships, indexes and default data on first connection, preserve all data afterwards (WordPress-style)';

    public function handle(): int
    {
        $before = DatabaseBootstrapper::status();
        $this->printState($before);

        if ($this->option('status')) {
            return $before['reachable'] && $before['installed'] ? self::SUCCESS : self::FAILURE;
        }

        try {
            DatabaseBootstrapper::ensure();
        } catch (Throwable $e) {
            $this->newLine();
            $this->error($e->getMessage());

            return self::FAILURE;
        }

        $actions = DatabaseBootstrapper::actions();
        if ($actions !== []) {
            $this->newLine();
            $this->info('What happened in this run:');
            foreach ($actions as $action) {
                $this->line('  - '.$action);
            }
        }

        $this->newLine();
        $this->info('Resulting state:');
        $after = DatabaseBootstrapper::status();
        $this->printState($after);

        return $after['installed'] ? self::SUCCESS : self::FAILURE;
    }

    protected function printState(array $state): void
    {
        $reachable = $state['reachable'];

        $this->line(sprintf(
            'connection: %s (driver %s, database %s)',
            $state['connection'],
            $state['driver'],
            $state['database']
        ));

        $this->table(['check', 'value'], [
            ['reachable', $reachable ? 'yes' : 'no — fix the DB_* values in .env'],
            ['installed', ! $reachable ? 'unknown (unreachable)' : ($state['installed'] ? 'yes' : 'no — tables + default data will be created automatically')],
            ['migrations applied', ! $reachable ? '-' : (string) $state['ran']],
            ['pending migrations', ! $reachable ? '-' : (string) ($state['pending'] ?? '-')],
            ['users', ($state['users'] ?? null) === null ? '-' : (string) $state['users']],
        ]);
    }
}
