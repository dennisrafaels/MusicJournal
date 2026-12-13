# MusicJournal backend

Use Node.js 22 or newer. From the `backend` directory, run:

```powershell
npm.cmd ci
Copy-Item .env.example .env
```

Run the copy command when creating `.env` for the first time. Set `DB_PASSWORD` in `.env` to the local password for `musicjournal_user`. Quote the value if it contains `#` or leading or trailing spaces. Existing process environment variables take precedence over the file.

```powershell
npm.cmd run db:check
npm.cmd run dev
```

The database check uses the same pool that backend repositories can import. It verifies that MySQL accepts the configured account and that the existing `users` table can be queried. It reads zero user rows and makes no schema or data changes.

Express serves the web frontend at http://localhost:3000. `GET /api/health` returns HTTP 200 with `{"status":"ok"}` when Express is running. Use `db:check` to verify MySQL separately.

| File | Responsibility |
| --- | --- |
| `server.js` | Loads environment variables and starts Express. |
| `src/app.js` | Registers HTTP routes and serves the web frontend. |
| `src/config/env.js` | Loads `backend/.env` from a stable path. |
| `src/config/db.js` | Exports the shared mysql2 connection pool. |
| `scripts/check-db.js` | Checks MySQL and closes the pool before exiting. |
