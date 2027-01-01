<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ZERO TWO SHOP — database connection needed</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    min-height: 100vh; display: flex; align-items: center; justify-content: center;
    background: #101014; color: #f6f6f4; padding: 24px;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
  }
  .card { max-width: 680px; width: 100%; background: #17171c; border: 1px solid #2a2a32;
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
  ul { list-style: none; }
  li { padding-left: 20px; position: relative; margin-bottom: 10px; line-height: 1.55; color: #c9c9d1; font-size: 14px; }
  li::before { content: ""; position: absolute; left: 0; top: 8px; width: 8px; height: 2px; background: #e11d2e; }
  code { background: #101014; border: 1px solid #2a2a32; border-radius: 5px; padding: 1px 6px;
    font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace; font-size: 13px; color: #f6f6f4; }
  .foot { margin-top: 26px; font-size: 12px; color: #7c7c86; }
</style>
</head>
<body>
<div class="card">
  <span class="mark">ZERO TWO SHOP</span>
  <h1>Database connection needed</h1>
  <p class="lead">This store initializes its database automatically — tables, relationships, indexes
    and default data are created on the <strong>first successful connection</strong>, WordPress-style.
    Nothing has been created yet because the connection configured in <code>.env</code> could not be opened.</p>
  <div class="msg">{{ $message }}</div>
  <h2>How to finish the setup</h2>
  <ul>
    <li>Fill the <code>DB_*</code> values in <code>.env</code> for the connection
      <code>{{ $connection }}</code> (driver <code>{{ $driver }}</code>).</li>
    <li>Templates: <code>.env.mysql.example</code> for Option A — MySQL/MariaDB, or
      <code>.env.pgsql.example</code> for Option B — PostgreSQL. The target database is
      created automatically from those credentials when it does not exist yet.</li>
    <li>Save <code>.env</code> and reload this page — installation continues automatically.
      No SQL imports, no manual commands.</li>
  </ul>
  <p class="foot">Subsequent connections detect the existing installation and preserve all data.</p>
</div>
</body>
</html>
