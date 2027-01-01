<?php

namespace App\Support\Installer;

use RuntimeException;

/**
 * Thrown when the database is reachable but the automatic installation
 * (migrations / seeding) failed, or the install lock could not be obtained.
 * Rendered as a branded HTTP 500 screen by EnsureDatabaseInstalled.
 */
class InstallationFailedException extends RuntimeException
{
    //
}
