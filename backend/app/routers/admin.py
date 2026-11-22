"""Admin endpoints: departments, categories, users."""

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.auth import require_role
from app.core.database import get_db
from app.models.models import Category, Department, Role, User
from app.schemas import (
    CategoryIn,
    CategoryOut,
    DepartmentIn,
    DepartmentOut,
    UserOut,
)
from app.services import (
    create_category,
    create_department,
    list_categories,
    list_departments,
    list_users,
    update_category,
    update_department,
    update_user,
)

router = APIRouter(prefix="/admin", tags=["admin"])
_admin = Depends(require_role(Role.admin))


# --------------------------------------------------------------------- departments
@router.get("/departments", response_model=list[DepartmentOut])
def departments(db: Session = Depends(get_db), _: User = _admin) -> list[Department]:
    return list_departments(db)


@router.post(
    "/departments",
    response_model=DepartmentOut,
    status_code=status.HTTP_201_CREATED,
)
def create_department_endpoint(
    data: DepartmentIn, db: Session = Depends(get_db), _: User = _admin
) -> Department:
    return create_department(db, data.name, data.description)


@router.patch("/departments/{department_id}", response_model=DepartmentOut)
def update_department_endpoint(
    department_id: uuid.UUID,
    data: DepartmentIn,
    db: Session = Depends(get_db),
    _: User = _admin,
) -> Department:
    department = db.get(Department, department_id)
    if department is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "department_not_found")
    return update_department(db, department, data.name, data.description)


# ------------------------------------------------------------------------ categories
@router.get("/categories", response_model=list[CategoryOut])
def categories(db: Session = Depends(get_db), _: User = _admin) -> list[Category]:
    return list_categories(db)


@router.post(
    "/categories",
    response_model=CategoryOut,
    status_code=status.HTTP_201_CREATED,
)
def create_category_endpoint(
    data: CategoryIn, db: Session = Depends(get_db), _: User = _admin
) -> Category:
    return create_category(db, data.name, data.description, data.is_active)


@router.patch("/categories/{category_id}", response_model=CategoryOut)
def update_category_endpoint(
    category_id: uuid.UUID,
    data: CategoryIn,
    db: Session = Depends(get_db),
    _: User = _admin,
) -> Category:
    category = db.get(Category, category_id)
    if category is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "category_not_found")
    return update_category(db, category, data.name, data.description, data.is_active)


# ------------------------------------------------------------------------------ users
@router.get("/users", response_model=list[UserOut])
def users(db: Session = Depends(get_db), _: User = _admin) -> list[User]:
    return list_users(db)


@router.patch("/users/{user_id}", response_model=UserOut)
def update_user_endpoint(
    user_id: uuid.UUID,
    role: Optional[Role] = None,
    department_id: Optional[uuid.UUID] = None,
    is_active: Optional[bool] = None,
    db: Session = Depends(get_db),
    _: User = _admin,
) -> User:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "user_not_found")
    return update_user(db, user, role, department_id, is_active)
