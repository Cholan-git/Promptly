"""End-to-end API tests for Promptly backend."""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

# Use an isolated SQLite database for tests before importing app
TEST_DB_PATH = BACKEND_DIR / "test_promptly.db"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH.as_posix()}"
os.environ["GEMINI_API_KEY"] = ""

from app.database import Base, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.services.ai_service import AIServiceError, _classify_gemini_error  # noqa: E402


@pytest.fixture(autouse=True)
def reset_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="session", autouse=True)
def cleanup_test_db():
    yield
    engine.dispose()
    if TEST_DB_PATH.exists():
        try:
            TEST_DB_PATH.unlink()
        except OSError:
            pass


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


def _create_sample_project(client: TestClient) -> dict:
    res = client.post(
        "/api/projects",
        json={
            "name": "HabitPulse",
            "description": "A simple daily habit tracker that helps students build study streaks without guilt.",
            "problem_statement": "Students lose motivation after missing one day in strict streak apps.",
            "target_audience": "University and high school students.",
            "preferred_stack": "React, TypeScript, FastAPI, SQLite",
        },
    )
    assert res.status_code == 201, res.text
    return res.json()


def test_health_and_demo_status(client: TestClient):
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"
    assert health.json()["mode"] == "demo"
    assert health.json()["database"] == "connected"

    status = client.get("/api/status")
    assert status.status_code == 200
    body = status.json()
    assert body["mode"] == "demo"
    assert body["ai_configured"] is False
    assert "GEMINI_API_KEY" in body["message"]


def test_database_url_normalization():
    from app.config import _normalize_database_url

    assert _normalize_database_url("postgres://u:p@h:5432/db").startswith(
        "postgresql+psycopg://u:p@h:5432/db"
    )
    assert _normalize_database_url("postgresql://u:p@h:5432/db?sslmode=require").startswith(
        "postgresql+psycopg://u:p@h:5432/db?sslmode=require"
    )
    assert _normalize_database_url("sqlite:///./local.db") == "sqlite:///./local.db"


def test_project_crud_and_validation(client: TestClient):
    # Initially empty
    empty = client.get("/api/projects")
    assert empty.status_code == 200
    assert empty.json() == []

    # Invalid payload fails cleanly
    bad = client.post("/api/projects", json={"name": "A", "description": "short"})
    assert bad.status_code == 422

    # Create
    created = _create_sample_project(client)
    pid = created["id"]
    assert created["name"] == "HabitPulse"
    assert created["status"] == "discovery"

    # List & get
    listed = client.get("/api/projects").json()
    assert len(listed) == 1
    assert listed[0]["id"] == pid

    fetched = client.get(f"/api/projects/{pid}")
    assert fetched.status_code == 200
    assert fetched.json()["name"] == "HabitPulse"

    # Update
    updated = client.put(f"/api/projects/{pid}", json={"name": "HabitPulse Pro"})
    assert updated.status_code == 200
    assert updated.json()["name"] == "HabitPulse Pro"

    # Delete
    deleted = client.delete(f"/api/projects/{pid}")
    assert deleted.status_code == 204
    missing = client.get(f"/api/projects/{pid}")
    assert missing.status_code == 404


def test_full_discovery_spec_and_documents_workflow(client: TestClient):
    project = _create_sample_project(client)
    pid = project["id"]

    # 1. Start discovery
    start = client.post(f"/api/projects/{pid}/discovery/start")
    assert start.status_code == 200
    start_data = start.json()
    assert start_data["mode"] == "demo"
    assert len(start_data["messages"]) == 1
    assert start_data["messages"][0]["role"] == "assistant"
    assert start_data["messages"][0]["is_demo"] is True

    # Calling start again is idempotent
    start_again = client.post(f"/api/projects/{pid}/discovery/start")
    assert len(start_again.json()["messages"]) == 1

    # 2. Send discovery response
    reply = client.post(
        f"/api/projects/{pid}/messages",
        json={"content": "Professors and academic advisors may occasionally review anonymized progress reports."},
    )
    assert reply.status_code == 201
    reply_data = reply.json()
    user_msg_id = reply_data["user_message"]["id"]
    assert reply_data["assistant_message"]["is_demo"] is True
    assert reply_data["progress"]["covered_count"] >= 3

    # 3. Edit user response
    edited = client.put(
        f"/api/projects/{pid}/messages/{user_msg_id}",
        json={"content": "Students, peer study buddies, and academic advisors are the main stakeholders."},
    )
    assert edited.status_code == 200
    assert "peer study buddies" in edited.json()["content"]

    # Cannot edit assistant message
    assistant_id = reply_data["assistant_message"]["id"]
    forbidden_edit = client.put(
        f"/api/projects/{pid}/messages/{assistant_id}",
        json={"content": "Trying to overwrite AI"},
    )
    assert forbidden_edit.status_code == 400

    # 4. Finish discovery early
    finish = client.post(f"/api/projects/{pid}/discovery/finish")
    assert finish.status_code == 200
    assert finish.json()["project_status"] == "specification"

    # 5. Cannot generate documents before spec exists / is approved
    no_spec_doc = client.post(f"/api/projects/{pid}/documents/ba_doc/generate")
    assert no_spec_doc.status_code == 400

    # 6. Generate specification
    spec_res = client.post(f"/api/projects/{pid}/specification/generate")
    assert spec_res.status_code == 200
    spec = spec_res.json()
    assert spec["approved"] is False
    assert spec["is_demo"] is True
    parsed = json.loads(spec["content"])
    assert len(parsed["sections"]) == 16

    # Edit specification
    parsed["summary"] = "Edited HabitPulse specification summary."
    updated_spec = client.put(
        f"/api/projects/{pid}/specification",
        json={"content": json.dumps(parsed)},
    )
    assert updated_spec.status_code == 200
    assert "Edited HabitPulse" in updated_spec.json()["content"]

    # Still blocked from generating docs before approval
    unapproved_doc = client.post(f"/api/projects/{pid}/documents/ba_doc/generate")
    assert unapproved_doc.status_code == 400

    # Approve specification
    approved = client.post(f"/api/projects/{pid}/specification/approve")
    assert approved.status_code == 200
    assert approved.json()["approved"] is True

    # 7. Generate BA documentation
    ba = client.post(f"/api/projects/{pid}/documents/ba_doc/generate")
    assert ba.status_code == 200
    ba_data = ba.json()
    assert ba_data["is_demo"] is True
    assert "Business Analysis Document: HabitPulse" in ba_data["content"]
    assert "As a" in ba_data["content"]
    assert "Given" in ba_data["content"]

    # 8. Generate AI development prompt with custom stack
    dev = client.post(
        f"/api/projects/{pid}/documents/dev_prompt/generate",
        json={"preferred_stack": "Next.js, Prisma, PostgreSQL"},
    )
    assert dev.status_code == 200
    dev_data = dev.json()
    assert dev_data["is_demo"] is True
    assert "Next.js, Prisma, PostgreSQL" in dev_data["content"]
    assert "Master Build Prompt: HabitPulse" in dev_data["content"]

    # Project status should now be completed
    detail = client.get(f"/api/projects/{pid}").json()
    assert detail["status"] == "completed"
    assert detail["document_count"] == 2

    # 9. Edit and persist BA document
    edited_ba = client.put(
        f"/api/projects/{pid}/documents/ba_doc",
        json={"content": ba_data["content"] + "\n\n## Custom Addendum\nVerified edit persisted."},
    )
    assert edited_ba.status_code == 200
    re_read = client.get(f"/api/projects/{pid}/documents/ba_doc")
    assert "Custom Addendum" in re_read.json()["content"]

    # 10. Invalid document type rejected cleanly
    invalid_type = client.get(f"/api/projects/{pid}/documents/unknown_type")
    assert invalid_type.status_code == 400


def test_error_classification_and_safe_failure():
    err_key = _classify_gemini_error(Exception("API_KEY_INVALID: key abc123"))
    assert err_key.status_code == 401
    assert "abc123" not in err_key.message

    err_rate = _classify_gemini_error(Exception("429 RESOURCE_EXHAUSTED quota exceeded"))
    assert err_rate.status_code == 429

    err_net = _classify_gemini_error(Exception("Connection timed out reaching endpoint"))
    assert err_net.status_code == 503


def test_ai_service_error_returns_clean_http_error(client: TestClient):
    project = _create_sample_project(client)
    pid = project["id"]
    with patch(
        "app.routes.discovery.generate_discovery_reply",
        side_effect=AIServiceError("Rate limit reached.", status_code=429),
    ):
        res = client.post(f"/api/projects/{pid}/discovery/start")
        assert res.status_code == 429
        assert res.json()["detail"] == "Rate limit reached."
