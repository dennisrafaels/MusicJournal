# MusicJournal

## Project Overview

MusicJournal is a cross-platform app for discovering albums, rating them, and writing personal music reviews. It connects a **Web Browser**, **Electron Desktop**, and **Android** app to one shared **Express + MySQL** backend so your account and reviews stay in sync across devices.

Most streaming apps focus on playing the next track rather than giving listeners a quiet place to record what they actually think about an album. We built MusicJournal to fix that: you can search the global Spotify catalog, browse genres, check full tracklists, rate albums from 1 to 5 stars, and keep your reviews updated everywhere.

---

## Presentation Video

[![MusicJournal Presentation Video](docs/video-thumbnail.png)](YOUR_VIDEO_URL_HERE)

*(We will update this link and thumbnail image after uploading our presentation video.)*

---

## Contributors

We use GitHub branches, pull requests, and merges so everyone's work is tracked automatically on the repository:
`https://github.com/dennisrafaels/MusicJournal`

---

## Repository Structure

```text
MusicJournal/
├── server_src/
│   └── musicjournal-api/       # Express 5 + MySQL + Spotify + Swagger REST API
├── web_src/
│   └── musicjournal-web/       # Browser client (React 19 + Vite 6)
├── electron_src/
│   └── musicjournal-electron/  # Desktop client (Electron 35 + local IPC)
├── android_src/
│   └── MusicJournal/           # Android client (Kotlin + Jetpack Compose)
├── docs/
│   ├── SPECIFICATIONS.md       # Technical requirements, DB schema, and API docs
│   └── <presentation-slides>   # Pitch slides (PDF or PPTX)
├── package.json                # Helper scripts for running the Node projects
└── .gitignore                  # Excludes node_modules/, dist/, build/, .gradle/, .env, *.apk
```

---

## Prerequisites & Build Tools

The grading PC already has **Node.js v24** and **Android Studio**. To run everything locally, you also need:

- **MySQL 8.0+** running on `127.0.0.1:3306`
- **Spotify Developer App credentials** (`SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET`) for searching albums and loading tracklists — you can create a free app at https://developer.spotify.com/dashboard and copy both keys (no Spotify Premium needed)
- **Android SDK 37** and an **Android Emulator (API 26+)** in Android Studio (the app uses Kotlin 2.3.20, Jetpack Compose, AGP 9.1.1, Gradle 9.3.1, OkHttp 4.12.0, and Coil 2.7.0)
- **Swagger UI** (`swagger-ui-express`) is already bundled in `server_src/musicjournal-api` and starts automatically at `http://127.0.0.1:3000/api-docs` after `npm run install:all` — no separate install needed

---

## Database Setup (MySQL)

Create the `musicjournal` database and the two tables (`users` and `reviews`) before starting the backend. You can run the SQL below in **MySQL Workbench** or the MySQL CLI (`mysql -u root -p`), then make sure `DB_USER` and `DB_PASSWORD` in `.env` match your local MySQL account (for example `root`).

```sql
CREATE DATABASE IF NOT EXISTS musicjournal
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- Create the app user and grant access (replace with a strong password matching DB_PASSWORD in .env)
CREATE USER IF NOT EXISTS 'musicjournal_user'@'127.0.0.1' IDENTIFIED BY '<your_mysql_password>';
CREATE USER IF NOT EXISTS 'musicjournal_user'@'localhost' IDENTIFIED BY '<your_mysql_password>';
GRANT ALL PRIVILEGES ON musicjournal.* TO 'musicjournal_user'@'127.0.0.1';
GRANT ALL PRIVILEGES ON musicjournal.* TO 'musicjournal_user'@'localhost';
FLUSH PRIVILEGES;

USE musicjournal;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(50) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username)
);

CREATE TABLE IF NOT EXISTS reviews (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  spotify_album_id CHAR(22) NOT NULL,
  rating TINYINT UNSIGNED NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_reviews_user_album (user_id, spotify_album_id),
  CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);
```

---

## How to Build & Run Locally

### 1. Install dependencies & set up `.env`

From the root folder:

```sh
npm run install:all
cp server_src/musicjournal-api/.env.example server_src/musicjournal-api/.env
```

Open `server_src/musicjournal-api/.env` and fill in your local MySQL and Spotify values:

```env
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=musicjournal
DB_USER=musicjournal_user
DB_PASSWORD=<your_mysql_password>
SPOTIFY_CLIENT_ID=<your_spotify_client_id>
SPOTIFY_CLIENT_SECRET=<your_spotify_client_secret>
```

You can double-check both connections with:

```sh
npm run db:check
node server_src/musicjournal-api/scripts/check-spotify.js
```

> By default, Spotify searches use the global catalog. If you want to filter to a specific country, add `SPOTIFY_MARKET=TW` (or another country code) to `.env`.

### 2. Build the web app & start the server (`127.0.0.1:3000`)

```sh
npm run build:web
npm run start:server
```

- **Web app:** `http://127.0.0.1:3000` (Express serves `web_src/musicjournal-web/dist/`)
- **Health check:** `http://127.0.0.1:3000/api/health` (returns `{"status":"ok"}`)
- **Swagger UI:** `http://127.0.0.1:3000/api-docs`

If you want hot-reload while editing the frontend, run `npm run dev:web` and open `http://127.0.0.1:5173`. Vite proxies `/api` requests to `http://127.0.0.1:3000`.

### 3. Run the Electron desktop app (`127.0.0.1:3000`)

Keep the server running on `127.0.0.1:3000`, then open a second terminal:

```sh
npm run start:electron
```

Electron loads `http://127.0.0.1:3000` and keeps local access separate through `preload.cjs` IPC (`contextIsolation: true`, `nodeIntegration: false`). It saves activity logs locally in Electron's `userData` folder (`music-journal-activity.log`) and includes handlers to open the log folder or export JSON files.

### 4. Build & run the Android app (`10.0.2.2:3000`)

1. Open **Android Studio** and open the `android_src/MusicJournal` folder.
2. Wait for Gradle Sync to finish.
3. Start an **Android Emulator (API 26+)** and press **Run**.

- The app defaults to `http://10.0.2.2:3000/api`, which points to `127.0.0.1:3000` on your computer.
- Cleartext HTTP is enabled with `android:usesCleartextTraffic="true"` in `app/src/main/AndroidManifest.xml`.
- If you need to change the server URL, tap the **gear icon** in the top-right bar of the app.

### Optional: Quick Test Without Local MySQL / Spotify Setup

The steps above run the full stack locally (`127.0.0.1:3000` for Browser/Electron and `10.0.2.2:3000` for Android). If you want to test all three clients right away without setting up local MySQL tables or Spotify API keys first, you can connect to our hosted backend instead:

- **Web client:** run `npm run dev:railway` and open `http://127.0.0.1:5173` (proxies `/api` requests to the hosted server).
- **Electron client:** in a second terminal, run `npm run start:electron:railway` (loads `http://127.0.0.1:5173`).
- **Android client:** tap the **gear icon** in the top-right bar and switch to **Railway**.

---

## Testing Synchronization Across Clients

1. Start the server (`http://127.0.0.1:3000`), open the browser client (`http://127.0.0.1:3000`), launch Electron, and start the Android app on the emulator.
2. Create an account on one client and log in with that same account on the other two.
3. Pick any album from Explore (or filter by Genre), give it a rating, and post a review in the browser.
4. Open that same album or the **Journal -> Reviews** tab in Electron and Android (press **Refresh** if it was already open). The review, star rating, and average score will match across all three clients.
5. Try editing or deleting the review from another client and refreshing to verify the update goes back through MySQL.

---

## Documentation

- Technical specs and API reference: [docs/SPECIFICATIONS.md](docs/SPECIFICATIONS.md)
- OpenAPI 3.0 schema: [server_src/musicjournal-api/src/openapi.json](server_src/musicjournal-api/src/openapi.json)
