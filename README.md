# Promptly

**Think it. Structure it. Build it.**

Promptly is an AI-powered requirements engineering and prompt generation workspace that transforms unstructured ideas into professional Business Analysis (BA) documentation and implementation-ready AI development prompts compatible with tools like Claude, ChatGPT, Cursor, and Antigravity.

---

## Features

- **Landing Page** — Modern blue SaaS marketing site introducing Promptly's workflow.
- **Dashboard & Project Management** — Track total, recently updated, and completed projects with full create, search, filter, edit, and delete support backed by SQLite.
- **Plain-English Project Creation** — Beginner-friendly intake form with built-in example ideas.
- **AI Discovery Engine** — Guided interview that asks one focused question at a time across 10 requirements areas, remembers context, tracks progress, lets you edit previous answers, and supports finishing discovery early.
- **16-Section Specification Review** — Structured, editable specification that clearly separates **Confirmed** requirements from **AI Assumptions**, with inline editing, source toggling, Markdown preview, and an explicit approval gate.
- **Dual Document Workspace**:
  - **Tab 1: Business Analysis Documentation** (executive summary, business/functional/non-functional requirements, stakeholder analysis, user stories, Given/When/Then acceptance criteria, use cases, scope, assumptions & constraints)
  - **Tab 2: AI Development Prompt** (role, overview, requirements, workflows, UI/UX, stack override, frontend/backend architecture, database schema, API specs, security, error handling, testing, deliverables)
  - Both tabs support Markdown preview, live editing persisted in SQLite, one-click Copy, `.md` download, `.txt` download, and regeneration from the approved specification.
- **Transparent DEMO MODE** — Works completely end-to-end without an API key, clearly labeling every sample output as `DEMO MODE`.
- **Light / Dark Mode** — Full theme toggle saved in `localStorage`.

---

## Project Structure

```text
Promptly/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, size limits, error handlers
│   │   ├── config.py            # Environment config (.env)
│   │   ├── constants.py         # Discovery areas & 16 spec sections
│   │   ├── database.py          # SQLAlchemy SQLite engine & session
│   │   ├── models/
│   │   │   └── project.py       # Project, Message, Specification, Document models
│   │   ├── schemas/
│   │   │   └── project.py       # Pydantic validation & response schemas
│   │   ├── routes/
│   │   │   ├── health.py        # /api/health, /api/status
│   │   │   ├── projects.py      # Project CRUD endpoints
│   │   │   ├── discovery.py     # Discovery interview & message edit endpoints
│   │   │   ├── specifications.py# Spec generate, edit & approve endpoints
│   │   │   └── documents.py     # BA doc & dev prompt generate/edit endpoints
│   │   └── services/
│   │       ├── ai_service.py    # Google Gemini (google-genai) + safe error handling
│   │       ├── demo_service.py  # Clearly labelled deterministic DEMO MODE
│   │       └── prompts.py       # Engineered prompts for all 4 AI stages
│   ├── tests/
│   │   └── test_api.py          # End-to-end pytest API suite
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/          # UI primitives, Logo, MarkdownView, Badges, Dialogs
│   │   ├── hooks/               # Theme, Toast, AIStatus providers
│   │   ├── layouts/             # Sidebar AppLayout & ProjectLayout stepper
│   │   ├── lib/                 # Utility helpers
│   │   ├── pages/               # Landing, Dashboard, Projects, Create, Discovery, Spec, Docs, Settings
│   │   ├── services/            # Typed API client
│   │   ├── types/               # TypeScript models
│   │   ├── utils/               # Export (copy, .md, .txt) & spec parsing
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── vite.config.ts
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Python 3.10+** (verified on Python 3.12)
- **Node.js 20+ LTS** (for the React + Vite frontend)
- *(Optional)* A **Google Gemini API key** from Google AI Studio

---

## Environment Variable Setup & Gemini AI Configuration

1. Copy the example environment file:
   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```
2. Open `backend/.env` and set your key to enable live Gemini AI:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.5-flash-lite
   DATABASE_URL=sqlite:///./promptly.db
   CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
   MAX_REQUEST_SIZE=2097152
   ```
3. Leave `GEMINI_API_KEY` blank to run in clearly labelled **DEMO MODE** (no key required).

> **Security:** `GEMINI_API_KEY` is read exclusively by the Python FastAPI backend and is never sent to or bundled into the frontend.

---

## Installation

### Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

### Frontend

```powershell
cd frontend
npm install
```

---

## Running the Application

### 1. Start the Backend (Terminal 1)

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

- API URL: `http://127.0.0.1:8000`
- Interactive API docs: `http://127.0.0.1:8000/docs`

### 2. Start the Frontend (Terminal 2)

```powershell
cd frontend
npm run dev
```

- Local Application URL: `http://localhost:5173`

*(The Vite dev server proxies `/api` requests to `http://127.0.0.1:8000`.)*

---

## Running Tests

### Backend Tests (`pytest`)

```powershell
backend\.venv\Scripts\python.exe -m pytest backend\tests -v
```

### Frontend Type Check & Production Build

```powershell
cd frontend
npm run build
```

---

## Known Limitations (MVP Scope)

- Single-workspace MVP: authentication, billing, and multi-user collaboration are intentionally excluded.
- When `GEMINI_API_KEY` is not set, outputs use deterministic DEMO MODE templates (clearly labelled in the UI and documents).
- Live Gemini AI responses depend on your API quota, network access, and configured model availability.
