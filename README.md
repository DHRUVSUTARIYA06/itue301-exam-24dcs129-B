# React + Node.js Full-Stack Project

## Folder Structure

- `Frontend/` — React + Vite frontend (`http://localhost:5173`)
- `Backend/` — Node.js + Express backend (`http://localhost:5000`)

## Running Locally

Open two terminals in the project root:

### 1. Start the Backend

```bash
cd Backend
npm run dev
```

The API server listens on `http://localhost:5000` (health check at `GET /api/health`).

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
