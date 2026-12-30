# Music Journal — Project Specification

## 1. Title of Web Application
**Music Journal** — A Social Music Discovery, Rating, and Journaling Web & Desktop Application (inspired by [Musicboard](https://musicboard.app/)).

---

## 2. Purpose / Objectives
Music listeners often stream songs across platforms without a dedicated space to track, rate, review, and organize the music they love. **Music Journal** solves this by providing a unified platform where users can:
1. **Discover Music:** Browse popular tracks, new releases, music news, and explore a catalog of tracks, albums, and artists.
2. **Journal & Rate:** Write reviews, give star ratings (1–5 stars), bookmark favorite albums, and like tracks in a personal Music Journal.
3. **Manage Identity:** Register, log in, and maintain a personal profile with listening/review activity.
4. **Access Anywhere:** Interact with the same backend API through a **Browser Client**, an **Electron Desktop Client** (with local OS integration via IPC), and future **Android App** support.

---

## 3. Functions to Implement

### 3.1 Browser Client (Web Application — React + Vite)
Mapped directly to the application site map:
- **Auth**
  - **Register:** Create a new account with username, email, and password.
  - **Login / Logout:** Authenticate and receive a JWT access token; persist session in the browser.
- **Home**
  - **Track Lists:** View curated sections for *Popular Tracks* and *New Releases*.
  - **Music News:** Browse recent music industry / artist news cards.
  - **Quick Navigation:** Jump directly to album/track details or search.
- **Explore**
  - **Browse & Search:** Switch between **Tracks**, **Albums**, and **Artists** tabs with live keyword search and genre filtering.
  - **Item Detail View:** View album tracklists, artist bios, average rating, and community reviews; rate/review items, like tracks, and favorite albums.
- **Journal**
  - **My Reviews:** View, create, edit, and delete personal music reviews and star ratings.
  - **Favorite Albums:** View and manage the user's saved favorite albums.
  - **Liked Tracks:** View and manage the user's liked tracks.
- **Profile**
  - **User Details:** View and update display name, bio, and avatar URL; view summary stats (total reviews, favorite albums, liked tracks).

---

### 3.2 Electron Client (Desktop Application with IPC)
The Electron client wraps the Browser Client UI and uses **Inter-Process Communication (IPC)** (`ipcRenderer` via a secure `preload.js` `contextBridge` → `ipcMain`) to access local OS resources:
1. **Client-Side Activity Logging (Local File System):**
   - Every key user action performed in the client (e.g., `LOGIN`, `LOGOUT`, `CREATE_REVIEW`, `DELETE_REVIEW`, `LIKE_TRACK`, `FAVORITE_ALBUM`, `VIEW_PAGE`) is sent over IPC (`log:write`) to the Electron Main Process.
   - The Main Process appends a timestamped log line to a local file (`<userData>/music-journal-activity.log`) using Node.js `fs`.
   - Users can view recent logs inside the app (`log:read`) or open the log file location in Finder/Explorer (`log:open-folder`).
2. **Export Personal Journal to Local Disk (Bonus Local Resource Access):**
   - Users can export their reviews, favorite albums, and liked tracks to a local `.json` file using Electron's native Save Dialog (`dialog.showSaveDialog`) and `fs.writeFile` via IPC (`journal:export`).

---

### 3.3 Android App (Future Ideas)
*(Not required for the current phase; planned extensions using the same REST API)*
- **Quick Mobile Logging:** 1-tap track liking and star-rating widget right after listening on mobile.
- **Offline Review Drafts:** Save unfinished reviews locally using Android Room (SQLite) and sync automatically when back online.
- **Release Notifications:** Push notifications when a favorited artist drops a new album or track.
- **Shareable Review Cards:** Generate an image card of a user's album rating/review to share on Instagram Stories or messaging apps.

---

## 4. Communication Endpoints (REST API Contract)

- **Base URL:** `http://localhost:3000/api`
- **Content-Type:** `application/json`
- **Authentication:** Protected endpoints require the header:
  ```http
  Authorization: Bearer <jwt_token>
  ```
- **Standard Error Format (all endpoints):**
  ```json
  {
    "success": false,
    "error": {
      "code": "UNAUTHORIZED",
      "message": "Invalid or expired token"
    }
  }
  ```

---

### 4.1 Auth Endpoints

| Method | URL Path | Parameters / Body | Function |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Body: `{ "username": string, "email": string, "password": string }` | Register a new user account. |
| `POST` | `/api/auth/login` | Body: `{ "email": string, "password": string }` | Authenticate user and return a JWT token + user profile. |
| `POST` | `/api/auth/logout` | Header: `Authorization` | Invalidate current session / acknowledge logout. |

**Example Response (`POST /api/auth/login` — `200 OK`):**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "u_01",
      "username": "ruben",
      "email": "ruben@example.com",
      "bio": "Indie & R&B listener",
      "avatarUrl": ""
    }
  }
}
```

---

### 4.2 Home Endpoints

| Method | URL Path | Parameters / Body | Function |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/home/tracks` | Query: `?category=popular\|new_release&limit=10` | Retrieve lists of popular or newly released tracks for the Home page. |
| `GET` | `/api/home/news` | Query: `?limit=6` | Retrieve latest music news articles. |

**Example Response (`GET /api/home/tracks?category=popular` — `200 OK`):**
```json
{
  "success": true,
  "data": [
    {
      "id": "t_101",
      "title": "Midnight Echoes",
      "artistId": "ar_01",
      "artistName": "Luna Waves",
      "albumId": "al_01",
      "albumTitle": "After Hours Tape",
      "coverUrl": "https://example.com/covers/al_01.jpg",
      "durationSec": 214,
      "averageRating": 4.7,
      "releaseDate": "2026-10-15"
    }
  ]
}
```

---

### 4.3 Explore Endpoints

| Method | URL Path | Parameters / Body | Function |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/tracks` | Query: `?q=<search>&genre=<genre>&page=1&limit=20` | Search and list tracks. |
| `GET` | `/api/tracks/:id` | Path: `id` | Get full details and reviews for a single track. |
| `GET` | `/api/albums` | Query: `?q=<search>&genre=<genre>&page=1&limit=20` | Search and list albums. |
| `GET` | `/api/albums/:id` | Path: `id` | Get album details, tracklist, average rating, and reviews. |
| `GET` | `/api/artists` | Query: `?q=<search>&page=1&limit=20` | Search and list artists. |
| `GET` | `/api/artists/:id` | Path: `id` | Get artist bio, top tracks, and discography. |

**Example Response (`GET /api/albums/:id` — `200 OK`):**
```json
{
  "success": true,
  "data": {
    "id": "al_01",
    "title": "After Hours Tape",
    "artistId": "ar_01",
    "artistName": "Luna Waves",
    "genre": "Synthwave",
    "releaseDate": "2026-10-15",
    "coverUrl": "https://example.com/covers/al_01.jpg",
    "averageRating": 4.6,
    "tracks": [
      { "id": "t_101", "title": "Midnight Echoes", "durationSec": 214 }
    ],
    "reviews": [
      {
        "id": "r_01",
        "userId": "u_01",
        "username": "ruben",
        "rating": 5,
        "content": "Incredible synth production from start to finish.",
        "createdAt": "2026-11-01T10:30:00Z"
      }
    ]
  }
}
```

---

### 4.4 Journal Endpoints (Protected — Requires `Authorization` Header)

| Method | URL Path | Parameters / Body | Function |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/journal/reviews` | Header: `Authorization` | List all reviews written by the logged-in user. |
| `POST` | `/api/journal/reviews` | Body: `{ "targetType": "album"\|"track", "targetId": string, "rating": 1-5, "content": string }` | Create a new review for an album or track. |
| `PUT` | `/api/journal/reviews/:id` | Path: `id`; Body: `{ "rating": 1-5, "content": string }` | Update an existing review owned by the user. |
| `DELETE` | `/api/journal/reviews/:id` | Path: `id` | Delete a review owned by the user. |
| `GET` | `/api/journal/favorites/albums` | Header: `Authorization` | List all albums favorited by the logged-in user. |
| `POST` | `/api/journal/favorites/albums/:albumId` | Path: `albumId` | Add an album to the user's Favorite Albums. |
| `DELETE` | `/api/journal/favorites/albums/:albumId` | Path: `albumId` | Remove an album from the user's Favorite Albums. |
| `GET` | `/api/journal/likes/tracks` | Header: `Authorization` | List all tracks liked by the logged-in user. |
| `POST` | `/api/journal/likes/tracks/:trackId` | Path: `trackId` | Like a track. |
| `DELETE` | `/api/journal/likes/tracks/:trackId` | Path: `trackId` | Unlike a track. |

**Example Response (`POST /api/journal/reviews` — `201 Created`):**
```json
{
  "success": true,
  "data": {
    "id": "r_02",
    "userId": "u_01",
    "targetType": "album",
    "targetId": "al_01",
    "targetTitle": "After Hours Tape",
    "rating": 5,
    "content": "Best late-night album of the year.",
    "createdAt": "2026-12-11T14:50:00Z"
  }
}
```

---

### 4.5 Profile Endpoints (Protected — Requires `Authorization` Header)

| Method | URL Path | Parameters / Body | Function |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users/me` | Header: `Authorization` | Get the logged-in user's details and journal counts. |
| `PUT` | `/api/users/me` | Body: `{ "username"?: string, "bio"?: string, "avatarUrl"?: string }` | Update the logged-in user's profile details. |

**Example Response (`GET /api/users/me` — `200 OK`):**
```json
{
  "success": true,
  "data": {
    "id": "u_01",
    "username": "ruben",
    "email": "ruben@example.com",
    "bio": "Indie & R&B listener",
    "avatarUrl": "",
    "stats": {
      "reviewsCount": 12,
      "favoriteAlbumsCount": 5,
      "likedTracksCount": 24
    }
  }
}
```
