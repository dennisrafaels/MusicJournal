# MusicJournal Specifications

## 1. Architecture Overview

MusicJournal uses one Express 5 REST API as the center of the system. The React web app, Electron desktop app, and Kotlin Android app all talk to this API over HTTP using JSON, and all user accounts and reviews live in MySQL.

```text
+-----------------------+   +------------------------+   +------------------------+
|  Web Client (React)   |   | Electron Desktop Client|   | Android Client (Kotlin)|
| http://127.0.0.1:3000 |   | http://127.0.0.1:3000  |   | http://10.0.2.2:3000   |
+-----------+-----------+   | + Local IPC File/Log   |   +-----------+------------+
            |               +-----------+------------+               |
            +---------------------------+----------------------------+
                                        |
                                        v
                    +----------------------------------------+
                    | Express 5 REST API (musicjournal-api)  |
                    |  /api/health  /api/auth  /api/albums   |
                    |  /api/reviews /api/users /api-docs     |
                    +-----------+---------------+------------+
                                |               |
                                v               v
                     +------------------+  +------------------------+
                     |   MySQL 8+ DB    |  |   Spotify Web API v1   |
                     | (users, reviews) |  | (Client Credentials)   |
                     +------------------+  +------------------------+
```

---

## 2. Local Network Setup

| Part | Folder | Tech Stack | Address Used |
| --- | --- | --- | --- |
| **Server** | `server_src/musicjournal-api/` | Node.js v24, Express 5, mysql2, bcrypt, Swagger UI | Listens on `PORT` (default `3000`) |
| **Browser Client** | `web_src/musicjournal-web/` | React 19, Vite 6, React Router 7, Motion | `http://127.0.0.1:3000` (or `127.0.0.1:5173` in dev) |
| **Electron Client** | `electron_src/musicjournal-electron/` | Electron 35 (Node IPC + Chromium) | `http://127.0.0.1:3000` |
| **Android Client** | `android_src/MusicJournal/` | Kotlin 2.3.20, Jetpack Compose, OkHttp 4.12, Coil 2.7 | `http://10.0.2.2:3000/api` (`usesCleartextTraffic="true"`) |

---

## 3. Functional Requirements

| ID | Feature | What it does | Clients |
| --- | --- | --- | --- |
| FR-01 | Register | Users can sign up with `username` (1–50 chars), `displayName` (1–100 chars), and `password` (1–72 UTF-8 bytes). Passwords are hashed with `bcrypt` before saving. | Web, Electron, Android |
| FR-02 | Login & Logout | Users log in with `username` and `password`. Wrong credentials return HTTP `401` and show `Invalid username or password`. | Web, Electron, Android |
| FR-03 | Home Page | Shows **Hot & Popular Albums** (`year:<currentYear>`) and **New Releases This Month** (`tag:new`), limited to 10 albums each in a 2x5 desktop grid with a cover marquee. | Web, Electron (Android shows featured hot albums) |
| FR-04 | Spotify Album Search | Live search across the global Spotify catalog with `type=all`, `type=album`, and `type=artist`. Supports pagination (`limit` 1–10, `offset + limit <= 1000`) and infinite scroll on Web. | Web, Electron, Android |
| FR-05 | Genre Browsing | 16 genres (`Pop`, `Hip-Hop`, `R&B`, `Rock`, `Alternative`, `Indie`, `Electronic`, `Jazz`, `K-Pop`, `J-Pop`, `Country`, `Latin`, `Classical`, `Soul`, `Metal`, `Soundtrack`). Because Spotify's `/search?type=album` treats plain genre words as album title keywords, each genre maps to curated artists and calls `type=artist` in parallel, then mixes and deduplicates the albums. | Web, Electron, Android |
| FR-06 | Album Details & Tracklist | Calls `GET /api/albums/:albumId` to show cover art, release info, full tracklist (ordered by disc and track number), track lengths (`m:ss`), and Spotify links. | Web, Electron, Android |
| FR-07 | Reviews CRUD | Logged-in users can post (`POST`), read (`GET` by album or by user), edit (`PUT`), and delete (`DELETE`) reviews in MySQL. Only one review is allowed per user per album (`409` on duplicates). Average rating and count are calculated in SQL. | Web, Electron, Android |
| FR-08 | Personal Journal | Shows the user's synced **My Reviews** (clicking a review card jumps straight to that album's review section) and **Favorite Albums** saved locally on the device. | Web, Electron, Android |
| FR-09 | User Profile | Shows review count, favorite count, `@username`, and editable display name/bio saved locally. | Web, Electron, Android |
| FR-10 | Electron Local IPC | Uses `preload.cjs` (`contextIsolation: true`, `nodeIntegration: false`) to write activity logs to `<userData>/music-journal-activity.log` and provide native file dialog/folder helpers. | Electron |

---

## 4. Non-Functional Requirements

- **Security:** `bcrypt` password hashing (10 rounds), parameterized SQL queries in `mysql2`, Electron `contextIsolation: true` and `nodeIntegration: false`, and `.env` ignored by Git.
- **Sync:** Any review created, edited, or deleted on one client saves straight to MySQL and shows up on the other two clients on reload/refresh.
- **Responsive Layout:** Web UI fits cleanly on both desktop (`1280x800`) and mobile (`390x844`) with no horizontal scroll. Android uses Material 3 Jetpack Compose layouts.
- **Error Handling:** Consistent `{ code, message, data }` JSON errors, Spotify token caching with shared refresh requests, `429 Retry-After` handling, and clear error messages without raw internal codes in the UI.

---

## 5. Database Schema (MySQL 8+)

### `users`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `INT UNSIGNED` | `PRIMARY KEY, AUTO_INCREMENT` | Returned as `userId` |
| `username` | `VARCHAR(50)` | `NOT NULL, UNIQUE` | Trimmed, 1–50 chars |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | `bcrypt` hash |
| `display_name` | `VARCHAR(100)` | `NOT NULL` | Trimmed, 1–100 chars |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Created time |

### `reviews`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `INT UNSIGNED` | `PRIMARY KEY, AUTO_INCREMENT` | Returned as `reviewId` |
| `user_id` | `INT UNSIGNED` | `NOT NULL, FK -> users(id)` | Owner (`ON DELETE CASCADE`) |
| `spotify_album_id` | `CHAR(22)` | `NOT NULL` | 22-character Spotify album ID |
| `rating` | `TINYINT UNSIGNED` | `NOT NULL, CHECK (1..5)` | Integer 1 to 5 |
| `review` | `TEXT` | `NOT NULL` | Review text (up to 65,535 UTF-8 bytes) |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Created time |
| `updated_at` | `TIMESTAMP` | `ON UPDATE CURRENT_TIMESTAMP` | Updated time |
| *Unique Key* | `(user_id, spotify_album_id)` | `UNIQUE` | One review per user per album |

---

## 6. REST API Endpoints

Base URL: `http://127.0.0.1:3000/api` (Browser/Electron) or `http://10.0.2.2:3000/api` (Android Emulator)  
Swagger UI: `http://127.0.0.1:3000/api-docs` | OpenAPI file: [server_src/musicjournal-api/src/openapi.json](../server_src/musicjournal-api/src/openapi.json)

### Health
| Method | Endpoint | Description | Response |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Check if Express is running | `200` `{"status": "ok"}` |

### Auth
| Method | Endpoint | Body | Responses |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Form-urlencoded or JSON: `username`, `password`, `displayName` | `201 SUCCESS` `{ userId, username, displayName }`, `400 INVALID_REQUEST`, `409 USERNAME_ALREADY_EXISTS` |
| `POST` | `/api/auth/login` | Form-urlencoded or JSON: `username`, `password` | `200 SUCCESS` `{ userId, username, displayName }`, `400 INVALID_REQUEST`, `401 INVALID_CREDENTIALS` |

### Albums (Spotify)
| Method | Endpoint | Parameters | Responses |
| --- | --- | --- | --- |
| `GET` | `/api/albums/search` | Query: `q` (required), `type` (`all` \| `album` \| `artist`), `limit` (1–10), `offset` (0–999, `offset + limit <= 1000`) | `200 SUCCESS` `{ albums[], limit, offset }`, `400`, `429 SPOTIFY_RATE_LIMITED`, `502 SPOTIFY_ERROR`, `503 SPOTIFY_UNAVAILABLE` |
| `GET` | `/api/albums/:albumId` | Path: 22-char Spotify `albumId` (no query params) | `200 SUCCESS` (album + `tracks[]`), `400`, `404 ALBUM_NOT_FOUND`, `429`, `502`, `503` |

### Reviews (MySQL)
| Method | Endpoint | Body / Query | Responses |
| --- | --- | --- | --- |
| `POST` | `/api/albums/:albumId/reviews` | JSON: `{ userId: <int>, rating: <1..5>, review: <string> }` | `201 SUCCESS` `{ reviewId, userId, albumId, rating, review }`, `400`, `404 USER_NOT_FOUND`, `409 REVIEW_ALREADY_EXISTS` |
| `GET` | `/api/albums/:albumId/reviews` | Path: `albumId` | `200 SUCCESS` `{ reviews[], averageRating, reviewCount }` |
| `GET` | `/api/users/:userId/reviews` | Path: positive int `userId` | `200 SUCCESS` `{ reviews[], reviewCount }` |
| `PUT` | `/api/reviews/:reviewId` | JSON: `{ userId: <int>, rating: <1..5>, review: <string> }` | `200 SUCCESS` (updated review), `400`, `403 REVIEW_OWNER_MISMATCH`, `404 REVIEW_NOT_FOUND` |
| `DELETE` | `/api/reviews/:reviewId` | Query: `?userId=<int>` | `200 SUCCESS` `{ reviewId }`, `400`, `403 REVIEW_OWNER_MISMATCH`, `404 REVIEW_NOT_FOUND` |

---

## 7. Current Limitations & Next Steps

- **Favorite Albums & Bio:** Stored locally per device (`localStorage` on Web/Electron, `SharedPreferences` on Android). Moving them to MySQL tables would sync those too.
- **Audio Previews:** Spotify no longer provides 30-second preview URLs for most apps, so tracklists focus on metadata and open-in-Spotify links.
- **Session Tokens:** Login currently verifies passwords with `bcrypt` and review ownership checks compare integer `userId`. Adding JWT or session tokens would make auth stricter in a production deployment.
