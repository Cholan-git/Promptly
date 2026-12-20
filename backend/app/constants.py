"""Shared domain constants for discovery areas and specification sections."""

from __future__ import annotations

DISCOVERY_AREAS: list[dict[str, str]] = [
    {"id": "problem_definition", "label": "Problem Definition"},
    {"id": "target_audience", "label": "Target Audience"},
    {"id": "stakeholders", "label": "Stakeholders"},
    {"id": "business_objectives", "label": "Business Objectives"},
    {"id": "functional_requirements", "label": "Functional Requirements"},
    {"id": "user_workflows", "label": "User Workflows"},
    {"id": "ui_ux", "label": "UI/UX Expectations"},
    {"id": "technical_preferences", "label": "Technical Preferences"},
    {"id": "security", "label": "Security Requirements"},
    {"id": "constraints", "label": "Constraints"},
]

DISCOVERY_AREA_IDS = [area["id"] for area in DISCOVERY_AREAS]
DISCOVERY_AREA_LABELS = {area["id"]: area["label"] for area in DISCOVERY_AREAS}

SPEC_SECTIONS: list[dict[str, str]] = [
    {"key": "project_overview", "title": "1. Project Overview"},
    {"key": "problem_statement", "title": "2. Problem Statement"},
    {"key": "proposed_solution", "title": "3. Proposed Solution"},
    {"key": "target_audience", "title": "4. Target Audience"},
    {"key": "stakeholders", "title": "5. Stakeholders"},
    {"key": "business_objectives", "title": "6. Business Objectives"},
    {"key": "functional_requirements", "title": "7. Functional Requirements"},
    {"key": "non_functional_requirements", "title": "8. Non-Functional Requirements"},
    {"key": "user_workflows", "title": "9. User Workflows"},
    {"key": "user_stories", "title": "10. User Stories"},
    {"key": "acceptance_criteria", "title": "11. Acceptance Criteria"},
    {"key": "ui_ux_requirements", "title": "12. UI/UX Requirements"},
    {"key": "technical_requirements", "title": "13. Technical Requirements"},
    {"key": "constraints", "title": "14. Constraints"},
    {"key": "assumptions", "title": "15. Assumptions"},
    {"key": "unresolved_questions", "title": "16. Unresolved Questions"},
]

DOCUMENT_TYPES = ("ba_doc", "dev_prompt")
PROJECT_STATUSES = ("discovery", "specification", "approved", "completed")
