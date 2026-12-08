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

```bash
cd Frontend
npm run dev
```

The React app runs on `http://localhost:5173` and proxies `/api/*` requests to `http://localhost:5000`.
