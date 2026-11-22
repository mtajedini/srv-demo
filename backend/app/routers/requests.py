"""Request endpoints: submit, list, detail, update, comments, attachments, activity."""

import re
import uuid
from pathlib import Path
from typing import Optional

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    UploadFile,
    status,
)
from sqlalchemy.orm import Session

from app.core.auth import get_current_user
from app.core.config import settings
from app.core.database import get_db
from app.models.models import Priority, Request, RequestStatus, User
from app.schemas import (
    ActivityOut,
    AttachmentOut,
    CommentIn,
    CommentOut,
    RequestCreate,
    RequestDetail,
    RequestFilters,
    RequestListOut,
    RequestOut,
    RequestUpdate,
)
from app.services import (
    add_comment,
    can_modify,
    can_view,
    create_request,
    list_requests,
    load_detail,
    register_attachment,
    update_request,
)

router = APIRouter(prefix="/requests", tags=["requests"])

_SAFE_NAME = re.compile(r"[^A-Za-z0-9._-]+")


def _safe_filename(name: str) -> str:
    cleaned = _SAFE_NAME.sub("_", name).strip("._")
    return cleaned[:120] or "file"


def request_filters(
    status: Optional[RequestStatus] = None,
    priority: Optional[Priority] = None,
    category_id: Optional[uuid.UUID] = None,
    department_id: Optional[uuid.UUID] = None,
    assignee_id: Optional[uuid.UUID] = None,
    mine: bool = False,
    q: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
) -> RequestFilters:
    return RequestFilters(
        status=status,
        priority=priority,
        category_id=category_id,
        department_id=department_id,
        assignee_id=assignee_id,
        mine=mine,
        q=q,
        limit=limit,
        offset=offset,
    )


def _get_visible(db: Session, user: User, request_id: uuid.UUID) -> Request:
    request = load_detail(db, request_id)
    if request is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="request_not_found")
    if not can_view(user, request):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="forbidden")
    return request


@router.post("", response_model=RequestOut, status_code=status.HTTP_201_CREATED)
def create(
    data: RequestCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Request:
    try:
        return create_request(db, user, data)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.get("", response_model=RequestListOut)
def list_all(
    filters: RequestFilters = Depends(request_filters),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> RequestListOut:
    total, items = list_requests(db, user, filters)
    return RequestListOut(total=total, items=items)


@router.get("/{request_id}", response_model=RequestDetail)
def detail(
    request_id: uuid.UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Request:
    return _get_visible(db, user, request_id)


@router.patch("/{request_id}", response_model=RequestOut)
def update(
    request_id: uuid.UUID,
    data: RequestUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Request:
    request = load_detail(db, request_id)
    if request is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="request_not_found")
    if not can_modify(user, request):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="forbidden")
    try:
        return update_request(db, request, user, data)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.post(
    "/{request_id}/comments",
    response_model=CommentOut,
    status_code=status.HTTP_201_CREATED,
)
def comment(
    request_id: uuid.UUID,
    data: CommentIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> CommentOut:
    request = _get_visible(db, user, request_id)
    return add_comment(db, request, user, data.body)


@router.get("/{request_id}/activity", response_model=list[ActivityOut])
def activity(
    request_id: uuid.UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list:
    request = _get_visible(db, user, request_id)
    return list(request.activities)


@router.post(
    "/{request_id}/attachments",
    response_model=AttachmentOut,
    status_code=status.HTTP_201_CREATED,
)
async def upload_attachment(
    request_id: uuid.UUID,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> AttachmentOut:
    request = _get_visible(db, user, request_id)
    content = await file.read()
    max_bytes = settings.max_upload_mb * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, detail="file_too_large")
    if not content:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="empty_file")

    upload_dir = Path(settings.upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)
    stored_name = f"{uuid.uuid4().hex}_{_safe_filename(file.filename or 'file')}"
    (upload_dir / stored_name).write_bytes(content)
    return register_attachment(
        db,
        request,
        user,
        filename=_safe_filename(file.filename or "file"),
        stored_name=stored_name,
        content_type=file.content_type,
        size=len(content),
    )
