# Music Journal (Frontend + Electron Client)

A Musicboard-inspired **Music Journal** web & desktop client built with **React + Vite** and **Electron**.

## Quick Start

### 1. Run in the Browser (Development Mode)
```bash
npm run dev
```
Then open `http://localhost:5173` in your browser.

### 2. Run as the Electron Desktop App (with Local IPC Logging)
```bash
npm run electron:start
```
This builds the React app and launches it inside Electron. Every action (liking a track, favoriting an album, posting a review, logging in/out, exporting your journal) is automatically written to a local log file via Electron IPC (`electron/main.cjs` & `electron/preload.cjs`).
You can view the live log file and open its folder directly from the **Profile** page!

---

## Project Structure

- `PROJECT_SPEC.md` — Full assignment specification + REST API contract to share with your backend teammate.
- `src/pages/` — One file per section of your site map:
  - `HomePage.jsx` — Popular Tracks, New Releases, Music News
  - `ExplorePage.jsx` — Browse & search Tracks, Albums, Artists
  - `DetailPage.jsx` — Album/Track details, Like/Favorite, and Write Review
  - `JournalPage.jsx` — My Reviews, Favorite Albums, Liked Tracks + Export JSON
  - `ProfilePage.jsx` — User Details, Stats, and Client Activity Log viewer
  - `AuthPage.jsx` — Login & Register
- `src/api/client.js` — All backend API calls and Electron IPC helpers.
- `src/mocks/data.js` — Sample tracks, albums, artists, news, and reviews so you can work without waiting for the backend.
- `electron/main.cjs` & `electron/preload.cjs` — Electron desktop window and IPC handlers for local file logging and journal export.

---

## Connecting to Your Backend Friend's Server
When your backend teammate's API is running on `http://localhost:3000/api`:
1. Open `src/api/client.js`.
2. Change `export const USE_MOCK = true;` to `export const USE_MOCK = false;`.
3. Update `API_BASE_URL` if their server runs on a different port.
