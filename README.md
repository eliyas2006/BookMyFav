# Book My Fav – Sports Ticket Reservation System

A full-stack MERN Sports Ticket Reservation System inspired by BookMyShow, featuring live sports discovery, stadium venue management, atomic ticket reservations, digital passes, and role-based administration.

---

## Technology Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router, Axios, Lucide React
- **Backend:** Node.js (ES Modules), Express 5, Mongoose, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`
- **Database:** MongoDB Atlas (replica-set transactions for atomic seat inventory)
- **Containers & Hosting:** Docker, Docker Compose, Nginx, Vercel (Frontend), Render (Backend)

---

## Project Structure

```text
sports_reserve/
├── backend/
│   ├── src/
│   │   ├── config/          # env.js, database.js
│   │   ├── middlewares/     # auth.js, errorHandler.js
│   │   ├── models/          # User.js, Venue.js, Event.js, Booking.js
│   │   ├── routes/          # health.js, auth.js, events.js, venues.js, bookings.js
│   │   ├── utils/           # bookingPricing.js
│   │   ├── app.js
│   │   └── server.js
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── public/              # Static sports imagery and favicon
│   ├── src/
│   │   ├── api/             # client.js, eventsApi.js, bookingsApi.js, adminApi.js
│   │   ├── components/      # Navbar, Footer, EventCard, CategoryCard, ProtectedRoute, AdminRoute, AdminLayout
│   │   ├── context/         # AuthContext.jsx, authContextValue.js
│   │   ├── data/            # mockSportsData.js (categories & location metadata)
│   │   ├── pages/           # Home, Explore, EventDetails, BookingSummary, BookingConfirmation, MyBookings, Auth, admin/*
│   │   ├── utils/           # bookingStorage.js (pre-confirmation draft & pricing helpers)
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── .gitignore
├── docker-compose.yml
└── README.md
```

---

## Features

- **Public Sports Discovery:** Featured match hero, sports category navigation, sport/city/search filtering, sorting, pagination, and event details with participating teams and live seat availability.
- **JWT Authentication:** Registration, login, session restoration via `/api/auth/me`, protected booking routes, and role-based admin authorization.
- **Atomic Ticket Reservations:** Server-authoritative pricing (6% booking fee, max 6 tickets per order) and Mongoose transactions preventing overselling and double cancellations.
- **Customer Passes:** Booking summary, confirmation lookup by reference, booking history (`My Bookings`), and self-service cancellation with inventory restoration.
- **Admin Console (`/admin`):** Live operations summary, event CRUD + status management, venue CRUD, and cross-user booking inspection.

---

## Prerequisites

- Node.js 20+ (LTS 22 recommended) and npm
- A **MongoDB Atlas** cluster (M0+ replica set for transactions)
- Docker & Docker Compose (optional, for containerized builds)

---

## MongoDB Atlas Configuration

1. Create a cluster in MongoDB Atlas and create a database user with read/write permissions.
2. Under **Network Access**, allow your local IP (or `0.0.0.0/0` for Render/cloud deployments).
3. Copy your connection string (`mongodb+srv://...`, or the standard `mongodb://` seedlist URI if your network restricts DNS SRV lookups).
4. Set `MONGO_URI` in `backend/.env` (never commit `.env`).

---

## Local Setup

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env   # Fill in MONGO_URI and a 32+ char JWT_SECRET
npm run dev            # Starts Express 5 on http://localhost:3000
```

**Backend Environment Variables (`backend/.env.example`):**
- `PORT=3000`
- `HOST=0.0.0.0`
- `NODE_ENV=development`
- `CORS_ORIGIN=http://localhost:5173`
- `MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/arenapass?retryWrites=true&w=majority`
- `JWT_SECRET=<random-secret-at-least-32-chars>`
- `JWT_EXPIRES_IN=7d`

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env   # Optional locally; defaults to http://localhost:3000/api
npm run dev            # Starts Vite on http://localhost:5173
```

**Frontend Environment Variables (`frontend/.env.example`):**
- `VITE_API_BASE_URL=http://localhost:3000/api`

---

## API Overview

| Group | Endpoints | Auth |
| --- | --- | --- |
| **Health** | `GET /api/health` | Public |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Public / Bearer JWT |
| **Events** | `GET /api/events`, `GET /api/events/:slug` | Public |
| **Events (Admin)** | `POST /api/events`, `PUT /api/events/:id`, `PATCH /api/events/:id/status`, `DELETE /api/events/:id` | Admin |
| **Venues** | `GET /api/venues`, `GET /api/venues/:id` | Public |
| **Venues (Admin)** | `POST /api/venues`, `PUT /api/venues/:id`, `DELETE /api/venues/:id` | Admin |
| **Bookings** | `POST /api/bookings`, `GET /api/bookings/my`, `GET /api/bookings/:reference`, `PATCH /api/bookings/:reference/cancel` | Bearer JWT |
| **Admin Summary & Bookings** | `GET /api/bookings/admin/summary`, `GET /api/bookings/admin` | Admin |

---

## Docker Setup

Ensure `backend/.env` contains valid `MONGO_URI` and `JWT_SECRET` values, then run from the project root:

```bash
docker compose config
docker compose build
docker compose up -d
```

- **Frontend (Nginx):** `http://localhost:8080` (proxies `/api/*` to `backend:3000` and serves SPA fallback for React Router)
- **Backend (Express 5):** `http://localhost:3000`

---

## Deployment

### Backend on Render

- **Root Directory:** `backend`
- **Build Command:** `npm ci --omit=dev`
- **Start Command:** `npm start`
- **Environment Variables:**
  - `NODE_ENV=production`
  - `HOST=0.0.0.0`
  - `PORT=3000` *(or Render's injected `PORT`)*
  - `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app`
  - `MONGO_URI=<your-atlas-connection-string>`
  - `JWT_SECRET=<strong-random-32+-char-secret>`
  - `JWT_EXPIRES_IN=7d`

### Frontend on Vercel

- **Root Directory:** `frontend`
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **SPA Routing:** Configured via `frontend/vercel.json`
- **Environment Variables:**
  - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`

---

## Promoting an Admin User (MongoDB Atlas)

Public registration always assigns `role: "user"`. To promote an authorized administrator:
1. Register the account normally via `/auth` or `POST /api/auth/register`.
2. Open **MongoDB Atlas → Browse Collections → `users`**.
3. Locate the user by `email` and update `"role": "user"` to `"role": "admin"`.
4. Sign in again so newly issued tokens reflect `admin` privileges.

---

## Security Notes

- Passwords are hashed with `bcryptjs` (12 salt rounds) and `passwordHash` is excluded by default (`select: false`).
- Server-side pricing (`unitPrice`, `bookingFee`, `totalAmount`) and booking ownership (`req.user._id`) are strictly enforced on the backend.
- CORS is restricted to `CORS_ORIGIN`; stack traces are hidden when `NODE_ENV=production`.
- Never commit `.env` files or embed credentials in Docker images.
