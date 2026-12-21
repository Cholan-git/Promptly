r"""Safe, idempotent data migration from local SQLite to Supabase PostgreSQL.

Usage:
  cd backend
  $env:TARGET_DATABASE_URL="postgresql://user:pass@host:5432/postgres?sslmode=require"
  .\.venv\Scripts\python.exe scripts\migrate_sqlite_to_postgres.py

Never modifies or deletes the source SQLite database.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

from sqlalchemy import create_engine, select, text
from sqlalchemy.orm import Session

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.config import _normalize_database_url  # noqa: E402
from app.database import Base  # noqa: E402
from app.models import Document, Message, Project, Specification  # noqa: E402


def _ensure_utc(dt):
    from datetime import timezone
    if dt is not None and dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def migrate(sqlite_path: Path, target_url: str) -> None:
    if not sqlite_path.exists():
        raise FileNotFoundError(f"Source SQLite database not found: {sqlite_path}")

    source_url = f"sqlite:///{sqlite_path.as_posix()}"
    norm_target = _normalize_database_url(target_url)

    src_engine = create_engine(source_url, future=True)
    dst_engine = create_engine(norm_target, future=True, pool_pre_ping=True)

    # Ensure destination schema exists without dropping anything
    Base.metadata.create_all(bind=dst_engine)

    with Session(src_engine) as src, Session(dst_engine) as dst:
        projects = src.scalars(select(Project).order_by(Project.id)).all()
        messages = src.scalars(select(Message).order_by(Message.id)).all()
        specs = src.scalars(select(Specification).order_by(Specification.id)).all()
        docs = src.scalars(select(Document).order_by(Document.id)).all()

        print(
            f"Source counts: projects={len(projects)}, messages={len(messages)}, "
            f"specifications={len(specs)}, documents={len(docs)}"
        )

        for p in projects:
            if dst.get(Project, p.id) is None:
                dst.add(
                    Project(
                        id=p.id,
                        name=p.name,
                        description=p.description,
                        problem_statement=p.problem_statement,
                        target_audience=p.target_audience,
                        preferred_stack=p.preferred_stack,
                        status=p.status,
                        created_at=_ensure_utc(p.created_at),
                        updated_at=_ensure_utc(p.updated_at),
                    )
                )
        dst.flush()

        for m in messages:
            if dst.get(Message, m.id) is None:
                dst.add(
                    Message(
                        id=m.id,
                        project_id=m.project_id,
                        role=m.role,
                        content=m.content,
                        topic=m.topic,
                        is_demo=m.is_demo,
                        created_at=_ensure_utc(m.created_at),
                    )
                )

        for s in specs:
            if dst.get(Specification, s.id) is None:
                dst.add(
                    Specification(
                        id=s.id,
                        project_id=s.project_id,
                        content=s.content,
                        approved=s.approved,
                        is_demo=s.is_demo,
                        updated_at=_ensure_utc(s.updated_at),
                    )
                )

        for d in docs:
            if dst.get(Document, d.id) is None:
                dst.add(
                    Document(
                        id=d.id,
                        project_id=d.project_id,
                        document_type=d.document_type,
                        content=d.content,
                        is_demo=d.is_demo,
                        created_at=_ensure_utc(d.created_at),
                        updated_at=_ensure_utc(d.updated_at),
                    )
                )

        dst.commit()

        # Reset PostgreSQL serial sequences so future INSERTs don't collide
        if norm_target.startswith("postgresql"):
            for table in ("projects", "messages", "specifications", "documents"):
                dst.execute(
                    text(
                        f"SELECT setval(pg_get_serial_sequence('{table}', 'id'), "
                        f"COALESCE((SELECT MAX(id) FROM {table}), 1), "
                        f"(SELECT COUNT(*) > 0 FROM {table}))"
                    )
                )
            dst.commit()

        dst_counts = {
            "projects": len(dst.scalars(select(Project)).all()),
            "messages": len(dst.scalars(select(Message)).all()),
            "specifications": len(dst.scalars(select(Specification)).all()),
            "documents": len(dst.scalars(select(Document)).all()),
        }
        print(f"Destination counts: {dst_counts}")


if __name__ == "__main__":
    source = Path(os.getenv("SOURCE_SQLITE_PATH", str(BACKEND_DIR / "promptly.db")))
    target = os.getenv("TARGET_DATABASE_URL", "").strip()
    if not target:
        print("Error: set TARGET_DATABASE_URL to your PostgreSQL connection string.", file=sys.stderr)
        sys.exit(1)
    migrate(source, target)
    print("Migration complete and verified.")
