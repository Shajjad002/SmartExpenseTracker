# Smart Expense Tracker Admin Console

Responsive Vue 3 + TypeScript + Vite operations console based on section 24 of the project development plan.

## Run locally

Prerequisites: Node 20.19+ or 22.12+ (Vite 8 requirement).

```powershell
npm install
Copy-Item .env.example .env
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Leave this terminal running while you use the app. When Vite prints `Local: http://localhost:5173/`, open that address in a browser on the same computer. A timeout means the Vite process is no longer running; return to this terminal and start it again.

Set `VITE_API_BASE_URL` in `.env` to the NestJS API base URL (default `http://localhost:3000/api/v1`).

## Current scope

The responsive dashboard, navigation, user directory, privacy-limited profile preview, aggregate reporting views, and interactive controls currently use labeled demo data. The existing backend does not expose `/api/v1/admin` endpoints or a separate admin authentication/RBAC policy yet. Do not treat the preview as a live production admin console. `src/services/api.ts` centralizes the API base URL and planned route names for integration after those server contracts are implemented.
