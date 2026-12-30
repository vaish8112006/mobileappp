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

Fill in `backend/.env` with your Supabase project values (never commit real secrets).

## Run Locally

```powershell
uvicorn app.main:app --reload --port 8000
```

Interactive OpenAPI docs: `http://localhost:8000/docs`

## Endpoints

- `GET /health`
- `GET /api/v1/profile`, `PUT /api/v1/profile`, `DELETE /api/v1/profile`
- `GET /api/v1/career-breaks`, `POST /api/v1/career-breaks`, `PUT /api/v1/career-breaks/{id}`, `DELETE /api/v1/career-breaks/{id}`
- `GET /api/v1/explanations`, `POST /api/v1/explanations/generate`, `POST /api/v1/explanations`, `DELETE /api/v1/explanations/{id}`
- `GET /api/v1/practice/questions`, `POST /api/v1/practice/feedback`, `PUT /api/v1/practice/drafts`
- `GET /api/v1/export`

## Tests

```powershell
pytest
```
