# RTMWave

RTMWave is a full-stack real-time video meeting app with meeting creation, join by code, chat, profile management, and meeting analytics.

This folder contains the **React + Vite frontend**.
Backend lives in `../Backend` and provides REST APIs + Socket.IO signaling.

## Features

- User registration and login
- Create meeting and join meeting by code
- Real-time meeting room with:
	- WebRTC peer-to-peer media
	- Socket.IO signaling
	- In-room chat
	- Screen sharing
	- Active speaker and pinning support
- Meeting analytics/history table
- Profile edit page

## Tech Stack

### Frontend (`RTMWave/`)
- React 19
- Vite
- Socket.IO client

### Backend (`Backend/`)
- Node.js + Express
- Socket.IO
- MongoDB + Mongoose
- bcrypt for password hashing

## Project Structure

```text
RTMWave/
├── Backend/
│   ├── index.js
│   └── src/
│       ├── controllers/
│       ├── models/
│       └── routes/
└── RTMWave/
		├── src/
		│   ├── components/
		│   ├── page/
		│   └── services/
		└── public/
```

## API Overview

Base URL (default): `http://localhost:8000`

### Auth
- `POST /register`
- `POST /login`
- `POST /api/users/register`
- `POST /api/users/login`

### Meetings
- `GET /api/meetings`
- `POST /api/meetings`
- `GET /api/meetings/:meetingCode`
- `POST /api/meetings/:meetingCode/join`

### Socket Events (high level)
- `join-room`, `leave-room`
- `chat-message`
- `webrtc-offer`, `webrtc-answer`, `webrtc-ice-candidate`
- `screen-share-started`, `screen-share-stopped`

## Setup & Run

## 1) Backend

```bash
cd ../Backend
npm install
```

Create `Backend/.env`:

```env
PORT=8000
MONGO_URI=mongodb://127.0.0.1:27017/rtmwave
```

Run backend:

```bash
npm run dev
```

## 2) Frontend

```bash
cd ../RTMWave
npm install
```

Optional `RTMWave/.env` (if backend URL changes):

```env
VITE_API_BASE_URL=http://localhost:8000
```

Run frontend:

```bash
npm run dev
```

Open: `http://localhost:5173`

## Scripts

### Frontend (`RTMWave/`)
- `npm run dev` - start dev server
- `npm run build` - production build
- `npm run preview` - preview build
- `npm run lint` - run ESLint

### Backend (`Backend/`)
- `npm run dev` - start with nodemon
- `npm start` - start backend

## Screenshots

> Existing design screenshots from project assets:

### Login
![Login](./src/assets/stitch_login_screen_desktop/screen.png)

### Home / Landing
![Home](./src/assets/stitch/home_page_netflix_style/screen.png)

### Meetings Analytics
![Meetings Analytics](./src/assets/stitch/meeting_history_analytics/screen.png)

### Profile Settings
![Profile Settings](./src/assets/stitch/profile_settings/screen.png)

## Notes

- Ensure MongoDB is running before starting backend.
- Frontend falls back to `http://localhost:8000` if `VITE_API_BASE_URL` is not set.
- Meeting code generation and persistence are handled by backend.
