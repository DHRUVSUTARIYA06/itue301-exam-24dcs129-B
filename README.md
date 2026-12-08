# MediSlot — Clinic Appointment & Consultation Platform

## Project Overview

MediSlot is a full-stack clinic appointment management system supporting patient registration and login, real-time appointment booking with slot-conflict prevention, dynamic video/in-person fee calculation, client-side filtering, appointment cancellation, role-based doctor dashboards, in-memory doctor list caching, and asynchronous event-driven reminder processing.

## Technology Stack

- **Frontend:** React, Vite, React Router, Lucide React, CSS (warm brown & white theme)
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, JSON Web Tokens (`jsonwebtoken`), `bcrypt`, `node-cache`, Node.js `EventEmitter`

## Folder Structure

- `Frontend/` — React + Vite frontend (`http://localhost:5173`)
- `Backend/` — Node.js + Express backend (`http://localhost:5000`)

## Installation

```bash
# Install backend dependencies
cd Backend
npm install

# Install frontend dependencies
cd ../Frontend
npm install
```

## MongoDB Setup & Environment Variables

1. Ensure MongoDB is running locally on `127.0.0.1:27017` (or provide your MongoDB connection string).
2. Copy `Backend/.env.example` to `Backend/.env`:
   - `PORT=5000`
   - `CLIENT_URL=http://localhost:5173`
   - `MONGO_URI=mongodb://127.0.0.1:27017/medislot`
   - `JWT_SECRET=your_jwt_secret_here`
3. Copy `Frontend/.env.example` to `Frontend/.env`:
   - `VITE_API_URL=http://localhost:5000`

> Do not commit `.env` files to Git; only `.env.example` files are tracked.

## Running Locally

Open two terminals in the project root:

### 1. Start the Backend

Set `Backend/.env`:

```
PORT=5000
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/medislot
JWT_SECRET=your_jwt_secret_here
```

```bash
cd Backend
node server.js
```

The API server listens on `http://localhost:5000` (health check at `GET /api/v1/health`).

### 2. Start the Frontend

Set `Frontend/.env`:

```
VITE_API_URL=http://localhost:5000
```

```bash
cd Frontend
npm run dev
```

The React app runs on `http://localhost:5173`. API calls use `VITE_API_URL` from the reusable client in `Frontend/src/services/apiClient.js` (JWT is sent as `Authorization: Bearer <token>`). Do not hardcode API URLs in components.

## Exam Task 2 — Performance measurement (lazy loading)

DoctorPanel is loaded with `React.lazy()` and `Suspense`. Vite emits a separate chunk for that route.

### Recorded `npm run build` results (Frontend)

These numbers come from real `npm run build` runs in `Frontend/`. Do not replace them with estimates.

**Before lazy loading** (`DoctorPanel` imported eagerly in `App.jsx`):

```
dist/index.html                   0.93 kB │ gzip:  0.48 kB
dist/assets/index-DUg_ScBU.css   28.02 kB │ gzip:  6.18 kB
dist/assets/index-DaRRLzMO.js   312.85 kB │ gzip: 96.45 kB
```

- Main JS bundle: **`index-DaRRLzMO.js` — 312.85 kB** (96.45 kB gzip)
- DoctorPanel chunk: none (included in the main bundle)

**After lazy loading** (`React.lazy(() => import('./pages/DoctorPanel.jsx'))`):

```
dist/index.html                        0.93 kB │ gzip:  0.48 kB
dist/assets/index-DUg_ScBU.css        28.02 kB │ gzip:  6.18 kB
dist/assets/DoctorPanel-kuFZaDm0.js    5.95 kB │ gzip:  1.83 kB
dist/assets/index-CNaB1z9i.js        309.35 kB │ gzip: 96.37 kB
```

- Main JS bundle: **`index-CNaB1z9i.js` — 309.35 kB** (96.37 kB gzip)
- DoctorPanel chunk: **`DoctorPanel-kuFZaDm0.js` — 5.95 kB** (1.83 kB gzip)

**Change:** main JS dropped by **3.50 kB** because DoctorPanel is no longer in the initial bundle. A dedicated `DoctorPanel-*.js` file confirms the split.

| Build Mode | Main JS Bundle | Main JS Size (gzip) | DoctorPanel Chunk |
| --- | --- | --- | --- |
| Before lazy loading | `index-DaRRLzMO.js` | 312.85 kB (96.45 kB) | None (bundled in main) |
| After lazy loading | `index-CNaB1z9i.js` | 309.35 kB (96.37 kB) | `DoctorPanel-kuFZaDm0.js` — 5.95 kB (1.83 kB) |

To reproduce:

```bash
cd Frontend
npm run build
```

Look in the terminal for `DoctorPanel-*.js` and `index-*.js`.

### Screenshot and Slow 3G instructions (for submission)

Do not fabricate screenshots. Capture these from your own machine after `npm run build` / `npm run preview` or `npm run dev`.

**1. Build output screenshot**

1. Open a terminal in `Frontend/`.
2. Run `npm run build`.
3. Screenshot the Vite summary so both `index-*.js` and `DoctorPanel-*.js` are visible.

**2. Chrome DevTools Network screenshot (lazy chunk)**

1. Start the app (`npm run dev` or `npm run preview` after a build).
2. Sign in with the **doctor** demo account (`doctor@medislot.com` / `doctor123`).
3. Open Chrome DevTools → **Network**.
4. Enable **Disable cache**.
5. Filter by **JS**.
6. Reload, then open `/doctor` (or click Doctor Panel).
7. Screenshot the request for `DoctorPanel-*.js` (dev) or the hashed DoctorPanel chunk (preview/production). It should appear only when `/doctor` is opened, not on `/book` or `/my-appointments`.

**3. Slow 3G network testing**

1. In Network, open the throttling dropdown and choose **Slow 3G**.
2. Keep Disable cache on.
3. Hard-reload while logged in as a doctor, then navigate to `/doctor`.
4. Confirm the Suspense fallback **Loading doctor tools…** appears while the DoctorPanel chunk downloads, then the dashboard renders.
5. Screenshot the waterfall showing the DoctorPanel request delayed under Slow 3G.

**4. Opening `/doctor` and verifying lazy chunk download**

1. Log in as a patient — `/doctor` must redirect away (role guard).
2. Log in as a doctor with DevTools Network open.
3. Visit `http://localhost:5173/doctor`.
4. Confirm authentication (unauthenticated users go to login).
5. Confirm the DoctorPanel JavaScript file is fetched as its own request.


## Exam Task 3 — Backend API, Authentication & Architecture

### Authentication Instructions

1. Register a patient account via `POST /api/v1/auth/register` with `name`, `email`, `password`, and `phone` (the server always assigns `role: "patient"` and hashes the password with `bcrypt`).
2. Log in via `POST /api/v1/auth/login` with `email` and `password` to receive a signed JWT (`id` and `role`, valid for `1h`).
3. Include the token in protected requests using the HTTP header:

```
Authorization: Bearer <token>
```

### API Endpoint Documentation (`/api/v1`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | Register a new patient (`name`, `email`, `password`, `phone`), returns `user` (no password) and `token` (`201`) |
| `POST` | `/api/v1/auth/login` | Public | Verify credentials and return `user` and 1h JWT `token` (`200`) |
| `GET` | `/api/v1/doctors` | Public | List all doctors (`200`) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor (`doctor` role) | Update doctor profile details (`200`) |
| `POST` | `/api/v1/appointments` | Patient (`patient` role) | Validate input (`doctorId`, `date`, `timeSlot`, `visitType`), check slot conflicts (`409`), and book appointment (`201`) |
| `GET` | `/api/v1/appointments/my` | Patient (`patient` role) | Fetch appointments belonging to the logged-in patient (`200`) |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Patient (owner only) | Verify ownership (`403` otherwise) and cancel the appointment (`200`) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor (`doctor` role) | Update an appointment's status (`200`) |

### Richardson Maturity Model

**Level: Level 2 (HTTP Verbs & Status Codes)**

This API models distinct resources (`/auth`, `/doctors`, `/appointments`) and uses standard HTTP methods (`GET`, `POST`, `PATCH`) with semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not include hypermedia links (`HATEOAS`) in responses, so it sits at Level 2 rather than Level 3.


## Exam Task 4 — MongoDB Schemas, Business Rules & Seeding

### Database Setup & Exact Collections

- **Database:** MongoDB (`MONGO_URI` in `Backend/.env`, e.g. `mongodb://127.0.0.1:27017/medislot`).
- **Exact Collections (`timestamps: true`):**
  - `User` (`name`, `email` unique lowercase, `password` `select: false`, `phone` 10-digit regex, `role`: `patient | doctor | admin`, default `patient`)
  - `Doctor` (`name`, `specialization`, `consultationFee` min `100` max `5000`, `isAvailable` default `true`)
  - `Appointment` (`appointmentNo` unique `MS...`, `patientId`, `doctorId`, `date` stored at midnight UTC, `timeSlot`, `visitType` default `in-person`, `fee` min `0`, `status` default `booked`)
- **Indexes on `Appointment`:**
  - `{ doctorId: 1, date: 1, timeSlot: 1 }` (unique for non-cancelled statuses so cancelled slots can be rebooked)
  - `{ patientId: 1, date: -1 }`

### Seeding Doctors

Run the independent seed script from `Backend/`:

```bash
cd Backend
node seed.js
```

This seeds 4 doctors into the `Doctor` collection, including `General Physician`, `Dermatologist`, `Cardiologist`, and an unavailable doctor (`isAvailable: false`).

### Verified Test Scenarios

Tested against `node server.js` and MongoDB:
- Successful booking (`201`, midnight UTC date, server-generated `MS...` appointment number, in-person fee = `consultationFee`)
- Unavailable doctor (`400`)
- Invalid date (`400`) and invalid time slot (`400`)
- Duplicate slot booking (`409`)
- Cancelling a `booked` appointment (`200`) and rebooking the cancelled slot (`201`), plus rejecting cancellation of non-`booked` appointments (`400`)
- Video fee calculation (`Math.round(consultationFee * 0.8)`, ignoring client-supplied fee)
- Status transition guard (`booked` → `checked-in` → `in-consultation` → `completed`, rejecting skipped or backward transitions with `400`)
- `GET /api/v1/appointments/my` sorted newest first with `doctorId` populated with `name` and `specialization` only


## Exam Task 5 — Caching, Event-Driven Reminders & Scaling Analysis

### Part A — In-Memory Caching (`node-cache`)

- **Utility:** `Backend/utils/cache.js` configures `NodeCache({ stdTTL: 60 })` with cache key `doctors:all`.
- **Read (`GET /api/v1/doctors`):** Returns `X-Cache: MISS` after querying MongoDB and populating `doctors:all`, and `X-Cache: HIT` on subsequent requests within 60 seconds.
- **Invalidation (`PATCH /api/v1/doctors/:id`):** Deletes `doctors:all` so the next `GET /api/v1/doctors` returns `X-Cache: MISS` with fresh data.

### Part B — Measured Cache Performance (`GET /api/v1/doctors`)

Measured against `node server.js` on `http://127.0.0.1:5000/api/v1/doctors` (cache invalidated via `PATCH /api/v1/doctors/:id` between MISS runs):

| Run | Cache MISS (ms) | Cache HIT (ms) |
| --- | --- | --- |
| Run 1 | 5.16 | 2.82 |
| Run 2 | 3.58 | 2.05 |
| Run 3 | 4.31 | 1.98 |
| **Average** | **4.35** | **2.28** |

To reproduce in Postman: send `GET http://localhost:5000/api/v1/doctors` (check `X-Cache: MISS` and response time), resend immediately (`X-Cache: HIT`), and invalidate with `PATCH /api/v1/doctors/:id` between MISS runs.

### Part C — Event-Driven Background Processing

- `Backend/events/appointmentEvents.js` exports a shared instance of `AppointmentEventEmitter` extending Node's `EventEmitter`.
- `Backend/listeners/reminderListener.js` registers a single `appointment-booked` listener at startup (`Backend/server.js`), logs `[REMINDER] start - <timestamp>`, simulates a 2-second SMS delay, logs `[REMINDER] done - <timestamp>`, and catches errors so failures never crash the server.
- `POST /api/v1/appointments` emits `appointment-booked` and immediately returns `201` (~8–10 ms) without waiting for the 2-second reminder.

### Part D — Scaling Analysis (3 Backend Instances Behind a Load Balancer)

With 3 instances behind a load balancer, `node-cache` lives in each process's memory—causing inconsistent cache hits and stale reads when `PATCH /api/v1/doctors/:id` invalidates only one instance—while an in-process `EventEmitter` runs reminders only on the originating instance and loses queued jobs if that process restarts. Simultaneous slot bookings across different instances can also race past application-level `findOne` checks before writes complete. To scale horizontally, replace `node-cache` with shared **Redis** caching, offload reminders to a **Redis-backed message queue** (e.g. BullMQ) for durable worker processing, rely on **MongoDB's unique partial compound index** (or transactions) for atomic double-booking prevention, and keep every API instance **stateless**.

### Part E — Verification Checklist

1. First `GET /api/v1/doctors` returns `X-Cache: MISS`.
2. Second `GET /api/v1/doctors` returns `X-Cache: HIT`.
3. `PATCH /api/v1/doctors/:id` invalidates `doctors:all`.
4. Next `GET /api/v1/doctors` returns `X-Cache: MISS`.
5. `POST /api/v1/appointments` returns `201` immediately (~9.77 ms), while `[REMINDER] start` and `[REMINDER] done` (~2.01 s later) execute asynchronously in the background.


## Examination Evidence Screenshot Checklist

1. **MyAppointmentsPage** showing appointment cards with status and visit-type filters active.
2. **Postman** `POST /api/v1/appointments` returning `201 Created` with `appointmentNo` and server-computed `fee`.
3. **Postman** `POST /api/v1/appointments` double-booking conflict returning `409 Conflict`.
4. **Build output** (`npm run build` in `Frontend/`) showing separate `DoctorPanel-*.js` chunk.
5. **Chrome DevTools Network tab** showing `DoctorPanel` lazy chunk downloading under **Slow 3G** throttling.
6. **Postman / Network headers** showing `X-Cache: MISS` and `X-Cache: HIT` on `GET /api/v1/doctors`.
7. **Backend console** showing `[POST] [/api/v1/appointments] [201]` completing immediately before `[REMINDER] done`.
8. **MongoDB Compass / shell** showing a saved document in the `Appointment` collection.
