"""Business logic. Routers stay thin; all rules live here."""

import enum
import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.core import security
from app.models.models import (
    ActivityLog,
    Attachment,
    Category,
    Comment,
    Department,
    Request,
    RequestStatus,
    Role,
    User,
)
from app.schemas import RequestCreate, RequestUpdate


# --------------------------------------------------------------------- auth/users
def get_user_by_email(db: Session, email: str) -> Optional[User]:
    return db.scalar(select(User).where(User.email == email))


def create_user(
    db: Session,
    email: str,
    full_name: str,
    password: str,
    role: Role = Role.requester,
    department_id: Optional[uuid.UUID] = None,
) -> User:
    user = User(
        email=email,
        full_name=full_name,
        hashed_password=security.hash_password(password),
        role=role,
        department_id=department_id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def authenticate(db: Session, email: str, password: str) -> Optional[User]:
    user = get_user_by_email(db, email)
    if user is None or not user.is_active:
        return None
    if not security.verify_password(password, user.hashed_password):
        return None
    return user


# ------------------------------------------------------------------ scope helpers
def _scoped_where(user: User):
    """Row-level visibility rules for request queries."""
    if user.role in (Role.manager, Role.admin):
        return []
    if user.role == Role.agent:
        return [or_(Request.assignee_id == user.id, Request.department_id == user.department_id)]
    return [Request.requester_id == user.id]


def can_view(user: User, request: Request) -> bool:
    if user.role in (Role.manager, Role.admin):
        return True
    if user.role == Role.agent:
        if request.assignee_id == user.id:
            return True
        return (
            request.department_id is not None
            and request.department_id == user.department_id
        )
    return request.requester_id == user.id


def can_modify(user: User, request: Request) -> bool:
    if user.role == Role.admin:
        return True
    if user.role == Role.manager:
        return True
    if user.role == Role.agent:
        return request.assignee_id == user.id or (
            request.department_id is not None
            and request.department_id == user.department_id
        )
    # requester may edit only while the request is still fresh
    return request.requester_id == user.id and request.status == RequestStatus.submitted


# ---------------------------------------------------------------------- requests
def _next_ticket(db: Session) -> str:
    year = datetime.now().year
    prefix = f"REQ-{year}-"
    count = db.scalar(
        select(func.count(Request.id)).where(Request.ticket.like(f"{prefix}%"))
    )
    return f"{prefix}{(count or 0) + 1:04d}"


def log_activity(
    db: Session,
    request_id: uuid.UUID,
    actor_id: Optional[uuid.UUID],
    action: str,
    detail: Optional[str] = None,
) -> ActivityLog:
    entry = ActivityLog(
        request_id=request_id, actor_id=actor_id, action=action, detail=detail
    )
    db.add(entry)
    return entry


def load_detail(db: Session, request_id: uuid.UUID) -> Optional[Request]:
    return db.scalar(
        select(Request)
        .where(Request.id == request_id)
        .options(
            selectinload(Request.category),
            selectinload(Request.department),
            selectinload(Request.comments).selectinload(Comment.author),
            selectinload(Request.attachments),
            selectinload(Request.activities),
        )
    )


def create_request(db: Session, actor: User, data: RequestCreate) -> Request:
    category = db.get(Category, data.category_id)
    if category is None or not category.is_active:
        raise ValueError("category_not_found")
    request = Request(
        ticket=_next_ticket(db),
        title=data.title,
        description=data.description,
        priority=data.priority,
        category_id=data.category_id,
        requester_id=actor.id,
    )
    db.add(request)
    db.flush()
    log_activity(db, request.id, actor.id, "created", "Request created")
    db.commit()
    db.refresh(request)
    return request


def update_request(
    db: Session, request: Request, actor: User, data: RequestUpdate
) -> Request:
    changes: list[str] = []

    if data.title is not None and data.title != request.title:
        request.title = data.title
        changes.append("title")
    if data.description is not None and data.description != request.description:
        request.description = data.description
        changes.append("description")
    if data.priority is not None and data.priority != request.priority:
        request.priority = data.priority
        changes.append("priority")
    if data.category_id is not None and data.category_id != request.category_id:
        category = db.get(Category, data.category_id)
        if category is None or not category.is_active:
            raise ValueError("category_not_found")
        request.category_id = data.category_id
        changes.append("category")
    if data.status is not None and data.status != request.status:
        request.status = data.status
        changes.append(f"status -> {data.status.value}")
    if data.department_id is not None and data.department_id != request.department_id:
        request.department_id = data.department_id
        changes.append("department")
    if data.assignee_id is not None and data.assignee_id != request.assignee_id:
        request.assignee_id = data.assignee_id
        changes.append("assignee")

    if changes:
        log_activity(db, request.id, actor.id, "updated", ", ".join(changes))
        db.commit()
        db.refresh(request)
    return request


def list_requests(db: Session, user: User, filters) -> tuple[int, list[Request]]:
    stmt = select(Request).where(*_scoped_where(user))
    if filters.status is not None:
        stmt = stmt.where(Request.status == filters.status)
    if filters.priority is not None:
        stmt = stmt.where(Request.priority == filters.priority)
    if filters.category_id is not None:
        stmt = stmt.where(Request.category_id == filters.category_id)
    if filters.department_id is not None:
        stmt = stmt.where(Request.department_id == filters.department_id)
    if filters.assignee_id is not None:
        stmt = stmt.where(Request.assignee_id == filters.assignee_id)
    if filters.q:
        like = f"%{filters.q}%"
        stmt = stmt.where(
            or_(Request.title.ilike(like), Request.description.ilike(like))
        )

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    stmt = (
        stmt.order_by(Request.created_at.desc())
        .limit(filters.limit)
        .offset(filters.offset)
    )
    return int(total), list(db.scalars(stmt).all())


def add_comment(
    db: Session, request: Request, author: User, body: str
) -> Comment:
    comment = Comment(request_id=request.id, author_id=author.id, body=body)
    db.add(comment)
    log_activity(db, request.id, author.id, "commented", body[:200])
    db.commit()
    db.refresh(comment)
    return comment


def register_attachment(
    db: Session,
    request: Request,
    uploader: User,
    filename: str,
    stored_name: str,
    content_type: Optional[str],
    size: int,
) -> Attachment:
    attachment = Attachment(
        request_id=request.id,
        uploader_id=uploader.id,
        filename=filename,
        stored_name=stored_name,
        content_type=content_type,
        size=size,
    )
    db.add(attachment)
    log_activity(db, request.id, uploader.id, "attachment", filename)
    db.commit()
    db.refresh(attachment)
    return attachment


# ------------------------------------------------------------------ admin data
def list_departments(db: Session) -> list[Department]:
    return list(db.scalars(select(Department).order_by(Department.name)))


def create_department(db: Session, name: str, description: Optional[str]) -> Department:
    department = Department(name=name, description=description)
    db.add(department)
    db.commit()
    db.refresh(department)
    return department


def update_department(
    db: Session, department: Department, name: Optional[str], description: Optional[str]
) -> Department:
    if name is not None:
        department.name = name
    if description is not None:
        department.description = description
    db.commit()
    db.refresh(department)
    return department


def list_categories(db: Session) -> list[Category]:
    return list(db.scalars(select(Category).order_by(Category.name)))


def create_category(
    db: Session, name: str, description: Optional[str], is_active: bool
) -> Category:
    category = Category(name=name, description=description, is_active=is_active)
    db.add(category)
    db.commit()
    db.refresh(category)
    return category


def update_category(
    db: Session, category: Category, name: Optional[str], description: Optional[str],
    is_active: Optional[bool],
) -> Category:
    if name is not None:
        category.name = name
    if description is not None:
        category.description = description
    if is_active is not None:
        category.is_active = is_active
    db.commit()
    db.refresh(category)
    return category


def list_users(db: Session) -> list[User]:
    return list(db.scalars(select(User).order_by(User.created_at)))


def update_user(
    db: Session, user: User, role: Optional[Role], department_id: Optional[uuid.UUID],
    is_active: Optional[bool],
) -> User:
    if role is not None:
        user.role = role
    if department_id is not None:
        user.department_id = department_id
    if is_active is not None:
        user.is_active = is_active
    db.commit()
    db.refresh(user)
    return user


# ---------------------------------------------------------------------- insights
def dashboard(db: Session, user: User) -> dict:
    where = _scoped_where(user)
    total = db.scalar(
        select(func.count(Request.id)).where(*where)
    ) or 0
    open_total = db.scalar(
        select(func.count(Request.id)).where(
            *where, Request.status.notin_([RequestStatus.closed, RequestStatus.rejected])
        )
    ) or 0

    def group_by(column) -> list[dict]:
        rows = db.execute(
            select(column, func.count(Request.id))
            .where(*where)
            .group_by(column)
        ).all()
        result = []
        for key, count in rows:
            if isinstance(key, enum.Enum):
                key = key.value
            result.append({"key": str(key), "count": int(count)})
        return result

    category_rows = db.execute(
        select(Category.name, func.count(Request.id))
        .join(Request, Request.category_id == Category.id)
        .where(*where)
        .group_by(Category.name)
    ).all()
    department_rows = db.execute(
        select(Department.name, func.count(Request.id))
        .join(Request, Request.department_id == Department.id)
        .where(*where)
        .group_by(Department.name)
    ).all()

    recent = list(
        db.scalars(
            select(Request).where(*where).order_by(Request.created_at.desc()).limit(5)
        )
    )

    return {
        "total": int(total),
        "by_status": group_by(Request.status),
        "by_priority": group_by(Request.priority),
        "by_category": [{"key": k, "count": int(c)} for k, c in category_rows],
        "by_department": [{"key": k, "count": int(c)} for k, c in department_rows],
        "open_total": int(open_total),
        "recent": recent,
    }


def report_rows(db: Session, user: User, filters) -> list[Request]:
    stmt = select(Request).where(*_scoped_where(user))
    if filters.status is not None:
        stmt = stmt.where(Request.status == filters.status)
    if filters.priority is not None:
        stmt = stmt.where(Request.priority == filters.priority)
    if filters.category_id is not None:
        stmt = stmt.where(Request.category_id == filters.category_id)
    if filters.department_id is not None:
        stmt = stmt.where(Request.department_id == filters.department_id)
    if filters.q:
        like = f"%{filters.q}%"
        stmt = stmt.where(
            or_(Request.title.ilike(like), Request.description.ilike(like))
        )
    return list(db.scalars(stmt.order_by(Request.created_at.desc()).limit(500)))
