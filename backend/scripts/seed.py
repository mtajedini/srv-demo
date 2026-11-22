"""Seed demonstration data.

Run from the backend directory:

    .venv/Scripts/python.exe -m scripts.seed

Idempotent: existing users/categories/departments are reused.
"""

import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.core import security  # noqa: E402
from app.core.database import SessionLocal  # noqa: E402
from app.models.models import (  # noqa: E402
    Category,
    Department,
    Priority,
    Request,
    RequestStatus,
    Role,
    User,
)
from app.schemas import RequestCreate, RequestUpdate  # noqa: E402
from app.services import (  # noqa: E402
    add_comment,
    create_category,
    create_department,
    create_request,
    create_user,
    get_user_by_email,
    update_request,
)

DEMO_PASSWORD = "demo12345"

DEPARTMENTS = [
    ("Support", "Technical support and troubleshooting"),
    ("Sales", "Commercial and onboarding requests"),
    ("Finance", "Invoices, contracts and payments"),
]

CATEGORIES = [
    ("Hardware", "Devices, printers and peripherals"),
    ("Software", "Applications, accounts and licenses"),
    ("Access", "Permissions and authentication"),
    ("Billing", "Invoices and payments"),
    ("Facilities", "Office and building services"),
    ("Other", "Anything that does not fit elsewhere"),
]


def _ensure_department(db, name: str, description: str) -> Department:
    for department in db.query(Department).all():
        if department.name == name:
            return department
    return create_department(db, name, description)


def _ensure_category(db, name: str, description: str) -> Category:
    for category in db.query(Category).all():
        if category.name == name:
            return category
    return create_category(db, name, description, True)


def _ensure_user(db, email: str, full_name: str, role: Role, password: str,
                 department: Department | None = None) -> User:
    existing = get_user_by_email(db, email)
    if existing is not None:
        return existing
    return create_user(
        db, email=email, full_name=full_name, password=password,
        role=role, department_id=department.id if department else None,
    )


def main() -> None:
    db = SessionLocal()
    try:
        departments = {
            name: _ensure_department(db, name, description)
            for name, description in DEPARTMENTS
        }
        categories = {
            name: _ensure_category(db, name, description)
            for name, description in CATEGORIES
        }

        admin = _ensure_user(db, "admin@demo.io", "Demo Admin", Role.admin, DEMO_PASSWORD)
        manager = _ensure_user(db, "manager@demo.io", "Demo Manager", Role.manager, DEMO_PASSWORD)
        agent = _ensure_user(
            db, "agent@demo.io", "Demo Agent", Role.agent, DEMO_PASSWORD,
            department=departments["Support"],
        )
        requester = _ensure_user(db, "user@demo.io", "Demo Requester", Role.requester, DEMO_PASSWORD)

        if db.query(Request).count() > 0:
            print("Requests already exist — skipping sample requests.")
        else:
            samples = [
                ("Laptop won't boot", "The laptop shows a black screen after the logo.", "Hardware",
                 Priority.high, RequestStatus.in_progress, departments["Support"], agent),
                ("Request Photoshop license", "Need a license for the design team.", "Software",
                 Priority.medium, RequestStatus.in_review, departments["Support"], agent),
                ("Invoice mismatch", "The March invoice total looks wrong.", "Billing",
                 Priority.urgent, RequestStatus.submitted, departments["Finance"], None),
                ("New hire access", "Create accounts for a new backend engineer.", "Access",
                 Priority.medium, RequestStatus.submitted, departments["Support"], None),
                ("Meeting room AC", "The air conditioning is too cold.", "Facilities",
                 Priority.low, RequestStatus.closed, departments["Support"], agent),
            ]
            for title, description, category_name, priority, status, department, assignee in samples:
                request = create_request(
                    db,
                    requester,
                    RequestCreate(
                        title=title,
                        description=description,
                        category_id=categories[category_name].id,
                        priority=priority,
                    ),
                )
                update_request(
                    db,
                    request,
                    manager,
                    RequestUpdate(
                        status=status,
                        department_id=department.id,
                        assignee_id=assignee.id if assignee else None,
                    ),
                )
                if status in (RequestStatus.in_progress, RequestStatus.closed):
                    add_comment(db, request, agent, "We are looking into this and will update shortly.")

            print(f"Seeded {len(samples)} demo requests.")

        print("Demo accounts (password: demo12345):")
        for user in (admin, manager, agent, requester):
            print(f"  {user.role.value:9s} {user.email}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
