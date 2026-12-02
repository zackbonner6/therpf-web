// Local development. `ng serve` uses this file.
export const environment = {
  production: false,
  // Bryson's FastAPI backend (uvicorn app.main:app --reload binds port 8000).
  // Keep the /api/v1 suffix: it's the router prefix in app/main.py.
  apiBaseUrl: 'http://127.0.0.1:8000/api/v1',
  // Google OAuth Web client ID. Leave blank for dev mode (no sign-in; backend
  // AUTH_MODE=development). Must match the backend's GOOGLE_CLIENT_ID.
  googleClientId: '',
};
