# Smart Expense Tracker Admin Console

Responsive Vue 3 + TypeScript + Vite operations console based on section 24 of the project development plan.

## Run locally

Prerequisites: Node 20.19+ or 22.12+ (Vite 8 requirement).

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Leave this terminal running while you use the app. Vite serves the admin panel at `http://127.0.0.1:3000/`. The NestJS API uses port 3001 to avoid a port conflict.

Set `VITE_API_BASE_URL` in `.env` to the NestJS API base URL (default `http://localhost:3001/api/v1`).

## Current scope

The responsive dashboard, navigation, user directory, privacy-limited profile preview, aggregate reporting views, and interactive controls currently use labeled demo data. The existing backend does not expose `/api/v1/admin` endpoints or a separate admin authentication/RBAC policy yet. Do not treat the preview as a live production admin console. `src/services/api.ts` centralizes the API base URL and planned route names for integration after those server contracts are implemented.

The login page calls `POST /api/v1/auth/login`. The current API authenticates regular user accounts and does not return an administrator role; a successful regular user login therefore does not unlock the admin dashboard. The page explains this and closes the user session. A dedicated admin authentication and role policy is still needed. **Explore the demo dashboard** opens the sample-data preview only; it does not create an authenticated admin session.

The sign-up link uses the existing `POST /api/v1/auth/register` endpoint to create a regular Smart Expense Tracker user. It does not create an administrator or grant access to the admin dashboard; admin accounts need a separate invitation/provisioning flow.

## Page components

- `src/pages/Login.vue` — administrator sign-in and demo preview (`/login`)
- `src/pages/Signup.vue` — personal account registration (`/signup`)
- `src/pages/Home.vue` — admin dashboard (`/home`; demo preview is `/home?demo=1`)
- `src/App.vue` — router outlet; page routes are registered in `src/router.ts`
