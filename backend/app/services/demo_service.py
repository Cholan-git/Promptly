"""Deterministic DEMO MODE generator used when GEMINI_API_KEY is not configured.

Every output produced here is clearly flagged with `is_demo=True` and includes
an explicit DEMO MODE label so users never mistake sample responses for live AI output.
"""

from __future__ import annotations

import json
import re
from typing import Any

from app.constants import DISCOVERY_AREA_IDS, DISCOVERY_AREA_LABELS, SPEC_SECTIONS

DEMO_QUESTIONS: list[tuple[str, str]] = [
    (
        "problem_definition",
        "To make sure we solve the right problem, what is the single biggest frustration or bottleneck your users currently experience without this solution?",
    ),
    (
        "target_audience",
        "Who will be the primary users of this application on day one, and how comfortable are they with technology?",
    ),
    (
        "stakeholders",
        "Besides end users, are there any other stakeholders involved — such as admins, managers, reviewers, or business owners?",
    ),
    (
        "business_objectives",
        "How will you measure success in the first 3 months after launch? (For example: active users, time saved, fewer errors, or sign-ups.)",
    ),
    (
        "functional_requirements",
        "What are the top 3 to 5 must-have features for your very first version (MVP) that users cannot live without?",
    ),
    (
        "user_workflows",
        "Walk me through the main journey: from the moment a user opens the app to the moment they finish their core task, what steps do they take?",
    ),
    (
        "ui_ux",
        "What look and feel do you envision — for example, a minimal dashboard, mobile-first layout, light/dark mode, or inspired by a specific product?",
    ),
    (
        "technical_preferences",
        "Do you have any preferred technologies, platforms (web, mobile, desktop), or third-party integrations you want to use?",
    ),
    (
        "security",
        "Will users need accounts and logins, or handle any sensitive/private data that requires extra security or privacy rules?",
    ),
    (
        "constraints",
        "Are there any important constraints I should capture — such as timeline, budget, team size, or features you explicitly want to leave out of v1?",
    ),
]


def _slug_words(text: str) -> set[str]:
    return set(re.findall(r"[a-z]{3,}", text.lower()))


def infer_covered_areas(project: dict[str, Any], messages: list[dict[str, Any]]) -> list[str]:
    covered: list[str] = []

    if len((project.get("problem_statement") or "").strip()) >= 12:
        covered.append("problem_definition")
    if len((project.get("target_audience") or "").strip()) >= 5:
        covered.append("target_audience")
    if len((project.get("preferred_stack") or "").strip()) >= 3:
        covered.append("technical_preferences")

    for idx, msg in enumerate(messages):
        if msg.get("role") == "user":
            # Look at the assistant question immediately preceding this user answer
            topic = None
            if idx > 0 and messages[idx - 1].get("role") == "assistant":
                topic = messages[idx - 1].get("topic")
            if topic and topic in DISCOVERY_AREA_IDS and topic not in covered:
                covered.append(topic)
            elif not topic:
                # Assign the next uncovered area as a fallback
                for area_id in DISCOVERY_AREA_IDS:
                    if area_id not in covered:
                        covered.append(area_id)
                        break

    # Preserve canonical order
    return [area_id for area_id in DISCOVERY_AREA_IDS if area_id in covered]


def _next_question(covered: list[str]) -> tuple[str, str]:
    for area_id, question in DEMO_QUESTIONS:
        if area_id not in covered:
            return area_id, question
    return "constraints", (
        "We have covered all 10 discovery areas! You can add any final notes or click "
        "**Finish Discovery** whenever you're ready to generate your structured specification."
    )


def generate_demo_discovery_reply(
    project: dict[str, Any],
    messages: list[dict[str, Any]],
    is_opening: bool = False,
) -> dict[str, Any]:
    covered = infer_covered_areas(project, messages)
    next_topic, question = _next_question(covered)
    all_done = len(covered) >= len(DISCOVERY_AREA_IDS)

    if is_opening:
        intro = (
            f"Welcome! I've reviewed your idea for **{project['name']}**. "
            f"In **DEMO MODE**, I'll guide you through a structured requirements interview one question at a time "
            f"using deterministic sample prompts (add `GEMINI_API_KEY` in `backend/.env` for live Gemini AI)."
        )
        reply = f"{intro}\n\n{question}"
    elif all_done:
        reply = (
            "**[DEMO MODE]** Thanks for sharing that! We have now gathered details across all 10 discovery areas. "
            "Feel free to add any extra clarifications or click **Finish Discovery** to generate your structured project specification."
        )
    else:
        last_user = next(
            (m["content"].strip() for m in reversed(messages) if m.get("role") == "user"),
            "",
        )
        snippet = last_user[:80] + ("..." if len(last_user) > 80 else "")
        ack = (
            f"Got it — I've noted your point about \"{snippet}\"."
            if snippet
            else "Thanks for that detail."
        )
        topic_label = DISCOVERY_AREA_LABELS.get(next_topic, "Requirements")
        reply = f"**[DEMO MODE]** {ack}\n\nNext up (**{topic_label}**): {question}"

    return {
        "reply": reply,
        "next_topic": next_topic,
        "covered_topics": covered,
    }


def _collect_user_notes_by_topic(messages: list[dict[str, Any]]) -> dict[str, list[str]]:
    notes: dict[str, list[str]] = {area_id: [] for area_id in DISCOVERY_AREA_IDS}
    for idx, msg in enumerate(messages):
        if msg.get("role") == "user":
            topic = None
            if idx > 0 and messages[idx - 1].get("role") == "assistant":
                topic = messages[idx - 1].get("topic")
            target = topic if topic in notes else "functional_requirements"
            text = msg["content"].strip()
            if text:
                notes[target].append(text)
    return notes


def _item(section_key: str, idx: int, text: str, source: str) -> dict[str, str]:
    return {"id": f"{section_key}-{idx}", "text": text, "source": source}


def generate_demo_specification(
    project: dict[str, Any],
    messages: list[dict[str, Any]],
) -> str:
    notes = _collect_user_notes_by_topic(messages)
    name = project["name"]
    desc = project["description"]
    problem = (project.get("problem_statement") or "").strip()
    audience = (project.get("target_audience") or "").strip()
    stack = (project.get("preferred_stack") or "").strip()

    def confirmed_or_assumption(
        key: str,
        user_values: list[str],
        default_items: list[str],
        prefix: str = "",
    ) -> list[dict[str, str]]:
        items: list[dict[str, str]] = []
        counter = 1
        for val in user_values:
            clean = f"{prefix}{val}".strip()
            items.append(_item(key, counter, clean, "confirmed"))
            counter += 1
        for fallback in default_items:
            items.append(_item(key, counter, fallback, "assumption"))
            counter += 1
        return items

    problem_confirmed = [p for p in [problem, *notes["problem_definition"]] if p]
    audience_confirmed = [a for a in [audience, *notes["target_audience"]] if a]
    stack_confirmed = [s for s in [stack, *notes["technical_preferences"]] if s]

    sections_data: dict[str, list[dict[str, str]]] = {
        "project_overview": [
            _item("project_overview", 1, f"{name}: {desc}", "confirmed"),
            _item(
                "project_overview",
                2,
                "Generated in DEMO MODE using deterministic templates — review and customize each item or connect Gemini API for live synthesis.",
                "assumption",
            ),
        ],
        "problem_statement": confirmed_or_assumption(
            "problem_statement",
            problem_confirmed,
            [
                f"Users lack a centralized, structured workflow to address the challenges described in {name}.",
                "Manual or ad-hoc workarounds cause wasted time, inconsistent quality, and lost context.",
            ],
        ),
        "proposed_solution": [
            _item("proposed_solution", 1, f"Deliver {name} as a guided, structured web application focused on solving the core user workflow.", "confirmed"),
            _item("proposed_solution", 2, "Provide persistent storage, clear status indicators, and streamlined onboarding so beginners can succeed immediately.", "assumption"),
        ],
        "target_audience": confirmed_or_assumption(
            "target_audience",
            audience_confirmed,
            ["Primary users who need an intuitive, low-friction interface without steep technical setup."],
        ),
        "stakeholders": confirmed_or_assumption(
            "stakeholders",
            notes["stakeholders"],
            [
                "Product Owner / Creator — defines scope, validates features, and reviews outcomes.",
                "End Users — interact with the core workflow daily.",
                "System Maintainer / Developer — builds, tests, and deploys the application.",
            ],
        ),
        "business_objectives": confirmed_or_assumption(
            "business_objectives",
            notes["business_objectives"],
            [
                "Deliver a usable MVP that validates the core value proposition end-to-end.",
                "Reduce manual effort and turnaround time for the primary user task.",
                "Achieve high reliability with zero data loss across restarts.",
            ],
        ),
        "functional_requirements": confirmed_or_assumption(
            "functional_requirements",
            notes["functional_requirements"],
            [
                f"FR-1: Allow users to create, view, edit, and delete core records within {name}.",
                "FR-2: Persist all user data reliably in a structured database.",
                "FR-3: Provide clear validation, status feedback, and empty-state guidance.",
                "FR-4: Enable quick search, filtering, or export of primary outputs.",
            ],
        ),
        "non_functional_requirements": [
            _item("non_functional_requirements", 1, "Performance: Core API responses should complete within 500ms under normal local load.", "assumption"),
            _item("non_functional_requirements", 2, "Usability: Responsive layout usable on both desktop and mobile viewports.", "assumption"),
            _item("non_functional_requirements", 3, "Reliability: Graceful error handling with clear user-facing messages and no unhandled crashes.", "assumption"),
            _item("non_functional_requirements", 4, "Maintainability: Clean modular separation between UI, API routes, services, and persistence layer.", "assumption"),
        ],
        "user_workflows": confirmed_or_assumption(
            "user_workflows",
            notes["user_workflows"],
            [
                f"Step 1: User opens {name} and reviews the overview dashboard or empty state.",
                "Step 2: User submits initial inputs through a guided, validated form.",
                "Step 3: User reviews, refines, and saves the generated or updated record.",
                "Step 4: User exports or reuses the finalized output outside the workspace.",
            ],
        ),
        "user_stories": [
            _item(
                "user_stories",
                1,
                f"As a primary user, I want to quickly start a new workflow in {name}, so that I can solve my problem without complicated setup.",
                "confirmed",
            ),
            _item(
                "user_stories",
                2,
                "As a returning user, I want my previous entries saved automatically, so that I can continue where I left off.",
                "assumption",
            ),
            _item(
                "user_stories",
                3,
                "As a user reviewing results, I want to edit and refine outputs directly, so that the final result matches my exact needs.",
                "assumption",
            ),
            _item(
                "user_stories",
                4,
                "As a collaborator or stakeholder, I want to export clean documentation, so that I can share or act on it immediately.",
                "assumption",
            ),
        ],
        "acceptance_criteria": [
            _item(
                "acceptance_criteria",
                1,
                f"Given a new user opens {name}, When they submit valid required fields, Then the record is persisted and displayed immediately.",
                "assumption",
            ),
            _item(
                "acceptance_criteria",
                2,
                "Given a user submits incomplete or invalid input, When they attempt to save, Then clear inline validation messages prevent invalid storage.",
                "assumption",
            ),
            _item(
                "acceptance_criteria",
                3,
                "Given saved data exists, When the application restarts, Then all previously saved records remain intact and accessible.",
                "assumption",
            ),
        ],
        "ui_ux_requirements": confirmed_or_assumption(
            "ui_ux_requirements",
            notes["ui_ux"],
            [
                "Clean, modern, minimal SaaS interface with clear visual hierarchy and accessible contrast.",
                "Consistent loading, empty, success, and error states across every view.",
                "Support responsive layouts and optional light/dark theme preference.",
            ],
        ),
        "technical_requirements": confirmed_or_assumption(
            "technical_requirements",
            stack_confirmed,
            [
                "Frontend: React, TypeScript, Vite, and Tailwind CSS.",
                "Backend: Python FastAPI with Pydantic validation and REST JSON API.",
                "Database: SQLite via SQLAlchemy ORM for zero-infrastructure MVP persistence.",
                "Security: Keep all secrets/API keys strictly in backend environment variables.",
            ],
        ),
        "constraints": confirmed_or_assumption(
            "constraints",
            notes["constraints"] + notes["security"],
            [
                "MVP scope prioritizes core end-to-end value over complex enterprise integrations.",
                "Secrets and configuration must not be hardcoded or exposed in client-side bundles.",
            ],
        ),
        "assumptions": [
            _item("assumptions", 1, "Initial rollout targets a single-workspace MVP without complex multi-tenant billing.", "assumption"),
            _item("assumptions", 2, "Users access the application through a modern desktop or mobile web browser.", "assumption"),
            _item("assumptions", 3, "This specification was generated in DEMO MODE — please confirm assumptions before approving.", "assumption"),
        ],
        "unresolved_questions": [
            _item("unresolved_questions", 1, "Should user authentication and role-based access control be added in phase 2?", "assumption"),
            _item("unresolved_questions", 2, "Which external integrations or export formats are highest priority after the MVP?", "assumption"),
        ],
    }

    payload = {
        "summary": (
            f"[DEMO MODE] Structured project specification for {name}, combining your confirmed inputs "
            f"with clearly marked AI assumptions."
        ),
        "sections": [
            {
                "key": sec["key"],
                "title": sec["title"],
                "items": sections_data.get(sec["key"], []),
            }
            for sec in SPEC_SECTIONS
        ],
    }
    return json.dumps(payload, indent=2)


def _parse_spec(spec_content: str) -> tuple[str, list[dict[str, Any]]]:
    try:
        parsed = json.loads(spec_content)
        return parsed.get("summary", ""), parsed.get("sections", [])
    except (ValueError, TypeError):
        return "", [{"key": "raw", "title": "Specification", "items": [{"id": "raw-1", "text": spec_content, "source": "confirmed"}]}]


def _items_by_key(sections: list[dict[str, Any]]) -> dict[str, list[dict[str, str]]]:
    return {s.get("key", ""): s.get("items", []) for s in sections}


def _bullet_list(items: list[dict[str, str]], show_labels: bool = True) -> str:
    if not items:
        return "- *(None specified)*"
    lines = []
    for item in items:
        label = ""
        if show_labels:
            label = " *(Confirmed)*" if item.get("source") == "confirmed" else " *(AI Assumption)*"
        lines.append(f"- {item.get('text', '')}{label}")
    return "\n".join(lines)


def generate_demo_ba_document(project: dict[str, Any], spec_content: str) -> str:
    _summary, sections = _parse_spec(spec_content)
    by_key = _items_by_key(sections)
    name = project["name"]

    fr_rows = []
    for i, item in enumerate(by_key.get("functional_requirements", []), start=1):
        status = "Confirmed" if item.get("source") == "confirmed" else "AI Assumption"
        fr_rows.append(f"| FR-{i:02d} | {item.get('text', '').replace('|', '/')} | Must | {status} |")
    fr_table = (
        "| ID | Requirement | Priority | Source |\n| --- | --- | --- | --- |\n" + "\n".join(fr_rows)
        if fr_rows
        else "No functional requirements recorded."
    )

    stakeholder_rows = []
    for i, item in enumerate(by_key.get("stakeholders", []), start=1):
        status = "Confirmed" if item.get("source") == "confirmed" else "AI Assumption"
        stakeholder_rows.append(f"| SH-{i:02d} | {item.get('text', '').replace('|', '/')} | {status} |")
    stakeholder_table = (
        "| ID | Stakeholder & Interest | Source |\n| --- | --- | --- |\n" + "\n".join(stakeholder_rows)
        if stakeholder_rows
        else "No stakeholders recorded."
    )

    return f"""# Business Analysis Document: {name}

> **DEMO MODE NOTICE:** This document was generated deterministically from your approved specification because `GEMINI_API_KEY` is not configured. Add your Gemini API key in `backend/.env` and regenerate for live AI-authored analysis.

---

## 1. Executive Summary

{_bullet_list(by_key.get("project_overview", []))}

{_bullet_list(by_key.get("proposed_solution", []))}

## 2. Problem Statement

{_bullet_list(by_key.get("problem_statement", []))}

## 3. Business Requirements

{_bullet_list(by_key.get("business_objectives", []))}

## 4. Functional Requirements

{fr_table}

## 5. Non-Functional Requirements

{_bullet_list(by_key.get("non_functional_requirements", []))}

## 6. Stakeholder Analysis

{stakeholder_table}

## 7. User Stories

{_bullet_list(by_key.get("user_stories", []))}

## 8. Acceptance Criteria (Given / When / Then)

{_bullet_list(by_key.get("acceptance_criteria", []))}

## 9. Use Cases

### UC-01: Primary End-to-End Workflow *(AI Assumption)*
- **Actor:** Primary User ({project.get('target_audience') or 'Target end user'})
- **Preconditions:** Application is running and accessible in a modern web browser.
- **Main Flow:**
{chr(10).join(f'  {idx}. {it.get("text", "")}' for idx, it in enumerate(by_key.get("user_workflows", []), start=1)) or '  1. User opens the application and completes the primary workflow.'}
- **Alternate Flow:** If validation fails, the system highlights invalid fields and preserves the user's draft input.
- **Postconditions:** Data is validated, persisted reliably, and available after restarting the application.

## 10. Scope and Exclusions

### In Scope (MVP)
{_bullet_list(by_key.get("functional_requirements", [])[:4])}

### Out of Scope (Deferred to Phase 2) *(AI Assumption)*
- Enterprise SSO, billing, and multi-tenant organization management.
- Native iOS/Android binaries (responsive web interface covers mobile access in MVP).
- Advanced analytics dashboards beyond core workflow metrics.

## 11. Assumptions and Constraints

### Constraints
{_bullet_list(by_key.get("constraints", []))}

### Assumptions
{_bullet_list(by_key.get("assumptions", []))}

### Unresolved Questions
{_bullet_list(by_key.get("unresolved_questions", []))}
"""


def generate_demo_dev_prompt(
    project: dict[str, Any],
    spec_content: str,
    preferred_stack: str | None = None,
) -> str:
    _summary, sections = _parse_spec(spec_content)
    by_key = _items_by_key(sections)
    name = project["name"]
    stack = (preferred_stack or project.get("preferred_stack") or "").strip() or (
        "React + TypeScript + Vite + Tailwind CSS (Frontend) | Python FastAPI + SQLAlchemy + SQLite (Backend)"
    )

    return f"""# Master Build Prompt: {name}

> **DEMO MODE NOTICE:** This implementation prompt was generated deterministically from your approved specification because `GEMINI_API_KEY` is not configured. Configure `GEMINI_API_KEY` in `backend/.env` and regenerate for live Gemini AI output.

---

## 1. AI Coding Assistant Role & Mission

Act as a senior full-stack software engineer, product designer, and QA engineer. Build a complete, functional, production-grade MVP of **{name}**. Do not stop at scaffolding or planning — implement the frontend, backend, database persistence, error handling, and automated tests, then verify the full workflow end-to-end.

## 2. Project Overview

{_bullet_list(by_key.get("project_overview", []))}

## 3. Problem Statement

{_bullet_list(by_key.get("problem_statement", []))}

## 4. Target Users

{_bullet_list(by_key.get("target_audience", []))}

## 5. Functional Requirements

{_bullet_list(by_key.get("functional_requirements", []))}

## 6. Non-Functional Requirements

{_bullet_list(by_key.get("non_functional_requirements", []))}

## 7. User Workflows

{_bullet_list(by_key.get("user_workflows", []))}

## 8. Page & UI Specifications

- **Landing / Overview Page:** Clear value proposition, quick-start CTA, and summary of core capabilities. *(AI Assumption)*
- **Workspace / Dashboard:** Summary cards, list of saved items, search/filter controls, and empty state guidance. *(AI Assumption)*
- **Create / Edit Flow:** Validated form with inline errors, helper text, and save confirmation. *(AI Assumption)*
- **Detail / Review View:** Structured view with edit, export, and delete actions with confirmation dialog. *(AI Assumption)*

## 9. UI/UX Expectations & Design System

{_bullet_list(by_key.get("ui_ux_requirements", []))}

## 10. Technology Stack

- **Requested / Selected Stack:** {stack}
{_bullet_list(by_key.get("technical_requirements", []))}

## 11. Frontend Architecture

- Organize into `src/components/`, `src/pages/`, `src/layouts/`, `src/services/`, `src/hooks/`, and `src/types/`. *(AI Assumption)*
- Centralize all HTTP calls in a typed API client module (`src/services/api.ts`).
- Manage loading, error, and optimistic/confirmed states cleanly with toast feedback.
- Ensure keyboard accessibility, semantic HTML, and responsive breakpoints (mobile, tablet, desktop).

## 12. Backend Architecture

- Organize into `app/main.py`, `app/config.py`, `app/database.py`, `app/models/`, `app/schemas/`, `app/routes/`, and `app/services/`. *(AI Assumption)*
- Load environment variables from `.env`; never hardcode credentials or expose them to the frontend.
- Configure CORS strictly to the local frontend origin(s).
- Enforce request size limits and Pydantic input validation on every endpoint.

## 13. Database Schema

*(AI Assumption — adapt table columns to domain specifics)*
- **Primary entity table (`items` or domain equivalent):** `id` (PK), `name`, `description`, `status`, `created_at`, `updated_at`.
- Enable SQLite foreign keys (`PRAGMA foreign_keys=ON`) and cascading deletes for child records.
- Create tables automatically on application startup using SQLAlchemy `Base.metadata.create_all()`.

## 14. API Specifications

*(AI Assumption — REST JSON API)*
- `GET /api/health` — Returns service health and configuration mode (never secrets).
- `GET /api/items` — List all records sorted by `updated_at DESC`.
- `POST /api/items` — Create a new record (validates body, returns `201 Created`).
- `GET /api/items/{{id}}` — Fetch single record (`404` if missing).
- `PUT /api/items/{{id}}` — Update record fields (`404` if missing).
- `DELETE /api/items/{{id}}` — Delete record and cascaded children (`200` or `204`).

## 15. Security Requirements

- Keep all API keys and secrets strictly in backend `.env`.
- Validate and sanitize all user inputs with Pydantic.
- Return safe, structured error messages without leaking stack traces or internal paths.
- Restrict CORS origins to trusted frontend URLs.
{_bullet_list(by_key.get("constraints", []))}

## 16. Error Handling & Edge Cases

- Handle missing records (`404`), validation errors (`422`), oversized payloads (`413`), and unexpected server failures (`500`).
- Display friendly inline errors and retry options in the UI without losing user input.
- Handle empty states cleanly for first-time users.

## 17. Testing Requirements

- Write automated backend tests (`pytest` + FastAPI `TestClient`) covering CRUD operations, validation errors, missing records, and persistence.
- Run a frontend TypeScript check and production build (`npm run build`).
- Manually verify all primary user flows, responsive layout, and error states.

## 18. Final Deliverables & Acceptance Checklist

- [ ] Complete frontend and backend source code.
- [ ] `.env.example` and `.gitignore` protecting secrets and local databases.
- [ ] Passing automated tests and clean frontend production build.
- [ ] Clear `README.md` with setup, environment, run, and testing instructions.
- [ ] All acceptance criteria verified:
{_bullet_list(by_key.get("acceptance_criteria", []), show_labels=False)}
"""
