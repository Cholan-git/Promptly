"""Initial schema for Promptly (SQLite & PostgreSQL compatible).

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-21
"""
from __future__ import annotations

from alembic import op
import sqlalchemy as sa

revision = "0001_initial_schema"
down_revision = None
branch_labels = None
depends_on = None


def _table_exists(name: str) -> bool:
    inspector = sa.inspect(op.get_bind())
    return name in inspector.get_table_names()


def upgrade() -> None:
    if not _table_exists("projects"):
        op.create_table(
            "projects",
            sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
            sa.Column("name", sa.String(length=200), nullable=False),
            sa.Column("description", sa.Text(), nullable=False),
            sa.Column("problem_statement", sa.Text(), nullable=False, server_default=""),
            sa.Column("target_audience", sa.Text(), nullable=False, server_default=""),
            sa.Column("preferred_stack", sa.String(length=300), nullable=False, server_default=""),
            sa.Column("status", sa.String(length=40), nullable=False, server_default="discovery"),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        )
        op.create_index("ix_projects_id", "projects", ["id"], unique=False)

    if not _table_exists("messages"):
        op.create_table(
            "messages",
            sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
            sa.Column(
                "project_id",
                sa.Integer(),
                sa.ForeignKey("projects.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column("role", sa.String(length=20), nullable=False),
            sa.Column("content", sa.Text(), nullable=False),
            sa.Column("topic", sa.String(length=100), nullable=True),
            sa.Column("is_demo", sa.Boolean(), nullable=False, server_default=sa.false()),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        )
        op.create_index("ix_messages_id", "messages", ["id"], unique=False)
        op.create_index("ix_messages_project_id", "messages", ["project_id"], unique=False)

    if not _table_exists("specifications"):
        op.create_table(
            "specifications",
            sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
            sa.Column(
                "project_id",
                sa.Integer(),
                sa.ForeignKey("projects.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column("content", sa.Text(), nullable=False),
            sa.Column("approved", sa.Boolean(), nullable=False, server_default=sa.false()),
            sa.Column("is_demo", sa.Boolean(), nullable=False, server_default=sa.false()),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
            sa.UniqueConstraint("project_id"),
        )
        op.create_index("ix_specifications_id", "specifications", ["id"], unique=False)
        op.create_index("ix_specifications_project_id", "specifications", ["project_id"], unique=True)

    if not _table_exists("documents"):
        op.create_table(
            "documents",
            sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
            sa.Column(
                "project_id",
                sa.Integer(),
                sa.ForeignKey("projects.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column("document_type", sa.String(length=40), nullable=False),
            sa.Column("content", sa.Text(), nullable=False),
            sa.Column("is_demo", sa.Boolean(), nullable=False, server_default=sa.false()),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
            sa.UniqueConstraint("project_id", "document_type", name="uq_project_document_type"),
        )
        op.create_index("ix_documents_id", "documents", ["id"], unique=False)
        op.create_index("ix_documents_project_id", "documents", ["project_id"], unique=False)


def downgrade() -> None:
    if _table_exists("documents"):
        op.drop_table("documents")
    if _table_exists("specifications"):
        op.drop_table("specifications")
    if _table_exists("messages"):
        op.drop_table("messages")
    if _table_exists("projects"):
        op.drop_table("projects")
