<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ZERO TWO SHOP — database installation failed</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    min-height: 100vh; display: flex; align-items: center; justify-content: center;
    background: #101014; color: #f6f6f4; padding: 24px;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
  }
  .card { max-width: 760px; width: 100%; background: #17171c; border: 1px solid #2a2a32;
    border-radius: 14px; padding: 36px 40px; }
  .mark { display: inline-flex; align-items: center; gap: 10px; font-weight: 800;
    letter-spacing: .18em; font-size: 12px; color: #a0a0ab; text-transform: uppercase; }
  .mark::before { content: "02"; background: #e11d2e; color: #fff; border-radius: 6px;
    padding: 4px 9px; font-size: 13px; letter-spacing: .05em; }
  h1 { font-size: 26px; margin: 18px 0 10px; }
  p.lead { color: #c9c9d1; line-height: 1.6; }
  .msg { margin: 18px 0; padding: 14px 16px; background: #211013; border: 1px solid #e11d2e55;
    border-left: 3px solid #e11d2e; border-radius: 8px; font-size: 14px; color: #ffd9de;
    word-break: break-word; }
  h2 { font-size: 15px; text-transform: uppercase; letter-spacing: .1em; color: #a0a0ab; margin: 22px 0 10px; }
  pre { background: #101014; border: 1px solid #2a2a32; border-radius: 8px; padding: 14px 16px;
    font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace; font-size: 12.5px;
    line-height: 1.5; color: #c9c9d1; overflow-x: auto; white-space: pre-wrap; word-break: break-word; }
  ul { list-style: none; }
  li { padding-left: 20px; position: relative; margin-bottom: 10px; line-height: 1.55; color: #c9c9d1; font-size: 14px; }
  li::before { content: ""; position: absolute; left: 0; top: 8px; width: 8px; height: 2px; background: #e11d2e; }
  .foot { margin-top: 26px; font-size: 12px; color: #7c7c86; }
</style>
</head>
<body>
<div class="card">
  <span class="mark">ZERO TWO SHOP</span>
  <h1>Automatic installation hit an error</h1>
  <p class="lead">The database connection succeeded, but creating the tables, relationships, indexes
    or default data failed. Nothing was overwritten — fix the cause below and reload.</p>
  <div class="msg">{{ $message }}</div>

  @if (! empty($actions))
    <h2>Steps completed in this run</h2>
    <ul>
      @foreach ($actions as $action)
        <li>{{ $action }}</li>
      @endforeach
    </ul>
  @endif

  @if (! empty($output))
    <h2>Command output</h2>
    <pre>{{ $output }}</pre>
  @endif

  <h2>Common fixes</h2>
  <ul>
    <li>Confirm the database user can <code>CREATE</code> tables in the target database
      (shared-hosting panels usually grant this to the credentials user).</li>
    <li>Check <code>storage/</code> is writable by the web server (the install lock and logs live there).</li>
    <li>Retry <code>php artisan db:auto-init</code> from a terminal for a full report.</li>
  </ul>
  <p class="foot">Connection <code>{{ $connection }}</code> — driver <code>{{ $driver }}</code>.</p>
</div>
</body>
</html>
