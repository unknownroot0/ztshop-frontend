<?php

namespace App\Support\Installer;

use RuntimeException;
use Throwable;

/**
 * Thrown when the database connection configured in .env cannot be opened.
 * The EnsureDatabaseInstalled middleware turns this into a branded setup
 * screen (HTTP 503) that walks the operator through fixing the credentials.
 */
class DatabaseUnavailableException extends RuntimeException
{
    public static function forConnection(string $connection, string $driver, Throwable $previous): self
    {
        return new self(
            "Could not connect to the '{$connection}' database connection (driver: {$driver}). "
            .'Check the DB_* values in .env — '.self::hint($driver),
            0,
            $previous
        );
    }

    protected static function hint(string $driver): string
    {
        return match ($driver) {
            'sqlite' => 'verify that the DB_DATABASE file path exists and is writable.',
            'mysql', 'mariadb' => 'verify host/port/user/password and that the MySQL or MariaDB server accepts connections (the PHP build also needs the pdo_mysql extension).',
            'pgsql' => 'verify host/port/user/password and that the PostgreSQL server accepts connections (the PHP build also needs the pdo_pgsql extension).',
            default => 'verify the connection settings in config/database.php.',
        };
    }
}
