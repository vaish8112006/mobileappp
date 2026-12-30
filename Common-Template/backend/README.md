# Resumenest FastAPI Backend

Python FastAPI REST backend connected to Supabase PostgreSQL (via user-scoped JWT forwarding so Row-Level Security enforces per-user isolation).

## Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `backend/.env`. The backend accepts
Supabase access tokens and forwards the user's bearer token to PostgREST so the
database applies its Row-Level Security policies. `SUPABASE_JWT_SECRET` is
optional and server-only; when unset, the API validates tokens with Supabase Auth.
Never put a service-role key or backend secret in the mobile app or source control.

## Run Locally

```powershell
uvicorn app.main:app --reload --port 8000
```

Interactive OpenAPI docs: `http://localhost:8000/docs`

Configure the Expo app's local `Source-Code/.env` with
`EXPO_PUBLIC_API_BASE_URL` pointing to an address reachable from the device or
emulator, plus the Supabase URL and anon key. These are public client settings,
not server secrets. Set `CORS_ORIGINS` for the development web origin when using
Expo web.

## REST endpoints

All `/api/v1` routes require `Authorization: Bearer <Supabase access token>`
unless marked public. Responses use camelCase JSON. Pydantic validation errors
return HTTP 422; missing/invalid tokens return HTTP 401. Supabase/database
connectivity errors return an explicit 5xx response.

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Public health check |
| GET, PUT, DELETE | `/api/v1/profile` | Read/update profile; delete the signed-in account and its data |
| GET, POST | `/api/v1/career-breaks` | List/create the signed-in user's breaks |
| PUT, DELETE | `/api/v1/career-breaks/{id}` | Update/delete an owned break |
| GET, POST | `/api/v1/explanations` | List/save user-reviewed explanations |
| POST | `/api/v1/explanations/generate` | Generate sentence sections from owned break IDs only |
| DELETE | `/api/v1/explanations/{id}` | Delete an owned explanation |
| GET | `/api/v1/practice/questions` | Public interview question list |
| POST | `/api/v1/practice/feedback` | Get neutral writing feedback |
| GET, PUT | `/api/v1/practice/drafts` | List/upsert authenticated user's practice drafts |
| GET | `/api/v1/export` | Export the authenticated user's data |

Generation uses only the submitted user's saved break details; it does not
invent activities or personal reasons. The returned explanation remains
editable in the mobile app before saving.

## Tests

```powershell
pytest
```
