<?php

namespace App\Http\Middleware;

use App\Support\Installer\DatabaseBootstrapper;
use App\Support\Installer\DatabaseUnavailableException;
use App\Support\Installer\InstallationFailedException;
use Closure;
use Illuminate\Http\Request;
use Throwable;

/**
 * Global first middleware: guarantees the database configured in .env is
 * reachable and installed. On the first successful connection it creates
 * every table, relationship, index and the default data (WordPress-style
 * zero-touch setup); on later connections it detects the existing
 * installation and preserves all data. If the database cannot be reached or
 * initialized, a branded setup screen is rendered instead of a stack trace.
 */
class EnsureDatabaseInstalled
{
    public function handle(Request $request, Closure $next): mixed
    {
        try {
            DatabaseBootstrapper::ensure();
        } catch (DatabaseUnavailableException $e) {
            return self::render($request, $e, 503, 'unavailable');
        } catch (InstallationFailedException $e) {
            return self::render($request, $e, 500, 'failed');
        }

        return $next($request);
    }

    protected static function render(Request $request, Throwable $e, int $status, string $view): mixed
    {
        if ($request->expectsJson()) {
            return response()->json([
                'error' => $view === 'unavailable' ? 'database_unavailable' : 'installation_failed',
                'message' => $e->getMessage(),
            ], $status);
        }

        return response()->view("installer.{$view}", [
            'message' => $e->getMessage(),
            'connection' => (string) config('database.default'),
            'driver' => (string) config('database.connections.'.config('database.default').'.driver'),
            'actions' => DatabaseBootstrapper::actions(),
            'output' => DatabaseBootstrapper::lastOutput(),
        ], $status);
    }
}
