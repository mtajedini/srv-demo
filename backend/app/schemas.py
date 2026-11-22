"""Pydantic schemas (request/response contracts)."""

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.models import Priority, RequestStatus, Role


# --------------------------------------------------------------------------- auth
class RegisterIn(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=1, max_length=255)
    password: str = Field(min_length=8, max_length=128)
    department_id: Optional[uuid.UUID] = None
    role: Role = Role.requester


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: EmailStr
    full_name: str
    role: Role
    department_id: Optional[uuid.UUID] = None
    is_active: bool
    created_at: datetime


# ----------------------------------------------------------------------- reference
class DepartmentIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    description: Optional[str] = Field(default=None, max_length=500)


class DepartmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    description: Optional[str] = None
    created_at: datetime


class CategoryIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    description: Optional[str] = Field(default=None, max_length=500)
    is_active: bool = True


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    description: Optional[str] = None
    is_active: bool


# ---------------------------------------------------------------------- requests
class RequestCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1)
    category_id: uuid.UUID
    priority: Priority = Priority.medium


class RequestUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, min_length=1)
    category_id: Optional[uuid.UUID] = None
    priority: Optional[Priority] = None
    status: Optional[RequestStatus] = None
    department_id: Optional[uuid.UUID] = None
    assignee_id: Optional[uuid.UUID] = None


class CommentIn(BaseModel):
    body: str = Field(min_length=1)


class CommentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    body: str
    created_at: datetime
    author_id: uuid.UUID


class AttachmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    filename: str
    content_type: Optional[str] = None
    size: int
    created_at: datetime
    uploader_id: uuid.UUID


class ActivityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    action: str
    detail: Optional[str] = None
    created_at: datetime
    actor_id: Optional[uuid.UUID] = None


class RequestOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    ticket: str
    title: str
    description: str
    status: RequestStatus
    priority: Priority
    requester_id: uuid.UUID
    category_id: uuid.UUID
    department_id: Optional[uuid.UUID] = None
    assignee_id: Optional[uuid.UUID] = None
    created_at: datetime
    updated_at: datetime


class RequestDetail(RequestOut):
    category: Optional[CategoryOut] = None
    department: Optional[DepartmentOut] = None
    comments: list[CommentOut] = []
    attachments: list[AttachmentOut] = []
    activities: list[ActivityOut] = []


class RequestFilters(BaseModel):
    status: Optional[RequestStatus] = None
    priority: Optional[Priority] = None
    category_id: Optional[uuid.UUID] = None
    department_id: Optional[uuid.UUID] = None
    assignee_id: Optional[uuid.UUID] = None
    mine: bool = False
    q: Optional[str] = None
    limit: int = Field(default=50, ge=1, le=200)
    offset: int = Field(default=0, ge=0)


class RequestListOut(BaseModel):
    total: int
    items: list[RequestOut]


# ---------------------------------------------------------------------- insights
class CountBucket(BaseModel):
    key: str
    count: int


class DashboardOut(BaseModel):
    total: int
    by_status: list[CountBucket]
    by_priority: list[CountBucket]
    by_category: list[CountBucket]
    by_department: list[CountBucket]
    open_total: int
    recent: list[RequestOut]
