# Therpf Web (Angular)

Frontend for Therpf.ai, ported from the React/Vite prototype to Angular
(standalone components, signals, built-in router). Talks to Bryson's FastAPI
backend (separate repo).

## Run it

```bash
npm install
npm start            # http://localhost:4200
```

Backend (separate terminal):

```bash
cd <backend repo>
python -m uvicorn app.main:app --reload     # http://127.0.0.1:8000
```

## Configure

`src/environments/environment.ts` (dev) and `environment.prod.ts` (build):

| Key | Meaning |
| --- | --- |
| `apiBaseUrl` | Backend base URL, keep the `/api/v1` suffix |
| `googleClientId` | Google OAuth Web client ID. Blank = dev mode, no sign-in (backend `AUTH_MODE=development`). Must equal the backend's `GOOGLE_CLIENT_ID` |

Allow the dev origin in your Google OAuth client: `http://localhost:4200`.

## Layout

```
src/app/
  app.config.ts / app.routes.ts     providers + routes (lazy loaded)
  core/                             services: api, auth (+interceptor), session store,
                                    theme (mode + accent), journal, local IndexedDB store
  components/                       shell (nav + container + crisis disclaimer), nav, bar
  screens/                          landing, home, honesty, transition, chat, blind-spot,
                                    summary, journal, life-planner, patterns, sign-in
  constants/                        levels, screens (route paths), life planner
src/styles/                         global CSS (design tokens in theme.css)
```

## Notes

- State lives in signal-based services (the old Zustand stores). Navigation is real routes;
  `SessionStore.goToScreen(SCREENS.X)` navigates.
- Chat, Blind Spot and Summary require an active session (guard redirects to /home after a refresh).
- Theme = Light / Dusk / Dark plus an accent color (curated + custom), auto-tuned for contrast.
- The summary calls `POST /summary/{session_id}` when the backend has it; until then it shows what is
  genuinely known plus manual takeaway/next-step notes saved on the device.
- Life Planner and Patterns are roadmap previews on mock data (`core/life-planner.client.ts`).
