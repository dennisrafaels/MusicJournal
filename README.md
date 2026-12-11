# MusicJournal

MusicJournal is a university project for discovering music, writing reviews, and keeping personal music collections.

## Run locally

Install Node.js 22 or newer, then run from the repository root:

```sh
cd backend
npm ci
npm run dev
```

Open http://localhost:3000. Use `npm start` in the same directory to run without file watching. To customize the port, copy `backend/.env.example` to `backend/.env` and edit `PORT`. Process environment variables take precedence.

## Repository layout

| Path | Responsibility |
| --- | --- |
| `backend/server.js` | Loads environment configuration and starts the HTTP listener. |
| `backend/src/app.js` | Configures Express, registers API routes, and serves the web frontend. |
| `backend/src/routes/`, `controllers/` | Map request paths to HTTP handlers. |
| `backend/src/services/`, `repositories/`, `models/` | Reserve space for business logic, data access, and domain models. |
| `backend/src/config/`, `middleware/`, `integrations/` | Reserve space for shared configuration, request middleware, and third-party API clients. |
| `web/` | Vanilla HTML, CSS, and JavaScript. MVC directories hold models, views, and controllers. `services/api.js` provides a shared JSON request function. |
| `electron/` | Reserved for a desktop client that will reuse the web UI and use IPC for local operations. |
| `android/` | Reserved for a Kotlin client using MVVM and HTTP. |
| `docs/` | Reserved for expanded API and project documentation. |

All clients will use the centralized Express REST API. MySQL access will belong to backend repositories. The browser uses relative API URLs because Express serves the UI and API on the same origin.

## Health check

`GET /api/health` takes no parameters or request body. It returns HTTP 200 with JSON `{"status":"ok"}` when the HTTP server is running.

```sh
curl http://localhost:3000/api/health
```
