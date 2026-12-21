# Promptly

**Think it. Structure it. Build it.**

Promptly is an AI-powered requirements engineering and prompt generation workspace that transforms unstructured ideas into professional Business Analysis (BA) documentation and implementation-ready AI development prompts compatible with tools like Claude, ChatGPT, Cursor, and Antigravity.

---

## Live Production URLs

- **Frontend (Vercel):** https://promptly-azure-three.vercel.app
- **Backend API (Render):** https://promptly-api-5de5.onrender.com
- **Health Check:** https://promptly-api-5de5.onrender.com/api/health
- **Database (Supabase PostgreSQL):** Project `promptly` (`ap-south-1`, Mumbai)

---

## Architecture

```text
React + TypeScript + Vite (Vercel)
        │  HTTPS REST JSON (VITE_API_URL)
        ▼
FastAPI + SQLAlchemy + Alembic (Render)
        ├── Google Gemini API (backend-only GEMINI_API_KEY)
        ▼
PostgreSQL (Supabase)  /  SQLite (local development default)
```

---

## Features

- **Landing Page** — Modern blue SaaS marketing page introducing Promptly's workflow.
- **Dashboard & Project Management** — Track total, recently updated, and completed projects with create, search, filter, edit, and delete support.
- **Plain-English Project Creation** — Beginner-friendly intake form with built-in example ideas.
- **AI Discovery Engine** — Guided interview asking one focused question at a time across 10 requirements areas, remembering context, tracking progress, supporting inline answer edits, and finishing discovery early.
- **16-Section Specification Review** — Structured, editable specification clearly separating **Confirmed** requirements from **AI Assumptions**, with inline editing, source toggling, Markdown preview, and an explicit approval gate.
- **Dual Document Workspace**:
  - **Tab 1: Business Analysis Documentation** (executive summary, business/functional/non-functional requirements, stakeholder analysis, user stories, Given/When/Then acceptance criteria, use cases, scope, assumptions & constraints)
  - **Tab 2: AI Development Prompt** (role, overview, requirements, workflows, UI/UX, stack override, frontend/backend architecture, database schema, API specs, security, error handling, testing, deliverables)
  - Markdown preview, live editing, one-click Copy, `.md` download, `.txt` download, and regeneration from the approved specification.
- **Transparent DEMO MODE** — Works end-to-end without an API key, clearly labeling every sample output as `DEMO MODE`.
- **Light / Dark Mode** — Saved locally in `localStorage`.

---

## Local Development Setup

### Prerequisites
- **Python 3.10+** (pinned to `3.12.10` for Render)
- **Node.js 20+ LTS**
- *(Optional)* A **Google Gemini API key**

### 1. Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
```
Edit `backend/.env` to add `GEMINI_API_KEY` (leave blank for DEMO MODE). Default `DATABASE_URL` uses local SQLite (`sqlite:///./promptly.db`).

Run backend:
```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Frontend
```powershell
cd frontend
npm install
npm run dev
```
- Local UI: `http://localhost:5173`
- Local API: `http://127.0.0.1:8000` (health check: `/api/health`)

---

## Environment Variables

### Backend (`backend/.env` locally, Render Dashboard in production)

| Variable | Example / Default | Purpose |
| --- | --- | --- |
| `ENVIRONMENT` | `production` (local: `development`) | Controls debug mode and health reporting |
| `DEBUG` | `false` | Always forced `false` when `ENVIRONMENT=production` |
| `GEMINI_API_KEY` | *(secret)* | Google Gemini API key (backend-only; blank = DEMO MODE) |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Active Gemini model |
| `DATABASE_URL` | `postgresql://...?sslmode=require` | Supabase PostgreSQL URL (or SQLite locally) |
| `CORS_ORIGINS` | `https://your-app.vercel.app,https://yourdomain.com` | Comma-separated allowed frontend origins |
| `MAX_REQUEST_SIZE` | `2097152` | Max request payload size in bytes (2 MB) |

### Frontend (`frontend/.env.example` locally, Vercel Dashboard in production)

| Variable | Example | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `https://promptly-api.onrender.com` | Public base URL of the deployed FastAPI backend (blank locally to use Vite proxy) |

---

## Database Migrations & SQLite → Supabase Transfer

### Schema Migrations (Alembic)
```powershell
cd backend
.\.venv\Scripts\python.exe -m alembic upgrade head
```
Render's `startCommand` in `render.yaml` runs `alembic upgrade head` automatically before starting Uvicorn.

### Migrating Existing Local SQLite Data to Supabase PostgreSQL
The migration script is idempotent, resets PostgreSQL sequences automatically, and never modifies or deletes your local SQLite file:
```powershell
cd backend
$env:TARGET_DATABASE_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require"
.\.venv\Scripts\python.exe scripts\migrate_sqlite_to_postgres.py
```

---

## Production Deployment Guide (Free Tier)

### 1. Supabase (PostgreSQL Database)
1. Create a free project on [Supabase](https://supabase.com).
2. Go to **Connect → Connection String → Session Pooler** (IPv4 compatible for Render free tier).
3. Copy the URI and append `?sslmode=require` if not present.

### 2. Render (FastAPI Backend)
1. Push your repo to GitHub.
2. On [Render](https://render.com), choose **New → Blueprint** and select this repository (uses [`render.yaml`](render.yaml)).
3. Supply the three `sync: false` environment variables:
   - `GEMINI_API_KEY`
   - `DATABASE_URL` (from Supabase)
   - `CORS_ORIGINS` (your Vercel URL, e.g. `https://promptly-xxx.vercel.app`)
4. Verify `https://<your-render-service>.onrender.com/api/health` returns `{"status": "ok", "database": "connected", ...}`.

### 3. Vercel (React Frontend)
1. On [Vercel](https://vercel.com), import the GitHub repository.
2. Set **Root Directory** to `frontend` (uses [`frontend/vercel.json`](frontend/vercel.json) for SPA routing & security headers).
3. Add environment variable `VITE_API_URL` = `https://<your-render-service>.onrender.com`.
4. Deploy and copy the resulting Vercel HTTPS URL back into Render's `CORS_ORIGINS`.

### 4. Custom Domain (Optional)
- **Apex (`yourdomain.com`):** Add in Vercel → Domains and apply the exact A/CNAME DNS records shown by Vercel.
- **`www.yourdomain.com`:** Add in Vercel and configure redirect to the apex domain.
- **`api.yourdomain.com`:** Add in Render → Custom Domains and apply the exact CNAME record shown by Render.
- After DNS propagates, update `CORS_ORIGINS` on Render and `VITE_API_URL` on Vercel (redeploy Vercel so the Vite bundle picks up the updated `VITE_API_URL`).

---

## Running Tests & Production Build

```powershell
# Backend tests
backend\.venv\Scripts\python.exe -m pytest backend\tests -v

# Frontend TypeScript check & production build
cd frontend
npm run build
```

---

## Known Free-Tier Limitations

- **Render Free Web Service:** Spins down after ~15 minutes of inactivity; the first request after sleep takes ~30–60 seconds to wake up.
- **Supabase Free Tier:** Pauses inactive projects after 7 days; limited to 500 MB database storage.
- **Single-workspace MVP:** No user authentication or billing; consider adding access control before promoting a public URL widely to protect your `GEMINI_API_KEY` quota.
