"""Insights endpoints: management dashboard and CSV report."""

import csv
import io
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.core.database import get_db
from app.models.models import Priority, RequestStatus, Role, User
from app.schemas import DashboardOut, RequestFilters, RequestOut
from app.services import dashboard, report_rows

router = APIRouter(prefix="/insights", tags=["insights"])


@router.get("/dashboard", response_model=DashboardOut)
def management_dashboard(
    db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> dict:
    return dashboard(db, user)


@router.get("/report", response_model=list[RequestOut])
def report(
    status: Optional[RequestStatus] = None,
    priority: Optional[Priority] = None,
    category_id: Optional[uuid.UUID] = None,
    department_id: Optional[uuid.UUID] = None,
    q: Optional[str] = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list:
    filters = RequestFilters(
        status=status,
        priority=priority,
        category_id=category_id,
        department_id=department_id,
        q=q,
    )
    return report_rows(db, user, filters)


@router.get("/report.csv")
def report_csv(
    status: Optional[RequestStatus] = None,
    priority: Optional[Priority] = None,
    category_id: Optional[uuid.UUID] = None,
    department_id: Optional[uuid.UUID] = None,
    q: Optional[str] = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> StreamingResponse:
    if user.role not in (Role.manager, Role.admin):
        from fastapi import HTTPException, status

        raise HTTPException(status.HTTP_403_FORBIDDEN, "forbidden")

    filters = RequestFilters(
        status=status,
        priority=priority,
        category_id=category_id,
        department_id=department_id,
        q=q,
    )
    rows = report_rows(db, user, filters)

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        ["ticket", "title", "status", "priority", "category_id", "department_id",
         "assignee_id", "requester_id", "created_at", "updated_at"]
    )
    for row in rows:
        writer.writerow(
            [
                row.ticket,
                row.title,
                row.status.value,
                row.priority.value,
                str(row.category_id),
                str(row.department_id or ""),
                str(row.assignee_id or ""),
                str(row.requester_id),
                row.created_at.isoformat(),
                row.updated_at.isoformat(),
            ]
        )
    buffer.seek(0)
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=requests-report.csv"},
    )
