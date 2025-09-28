from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from app.schemas.user import User as UserSchema, UserSimple, UserRoleUpdate
from app.crud.crud import get_user
from app.db.session import get_db
from app.models.models import User as UserModel, Role
from app.dependencies.auth import require_admin

router = APIRouter(prefix="/users", tags=["users"])

@router.get("/", response_model=List[UserSimple])
def list_users(
    page: Optional[int] = Query(None, ge=1),
    size: Optional[int] = Query(None, ge=1, le=1000),
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(require_admin),
):
    users_query = db.query(UserModel)
    if size:
        current_page = page or 1
        offset = (current_page - 1) * size
        users_query = users_query.offset(offset).limit(size)
    users = users_query.all()
    result: list[dict] = []
    for u in users:
        result.append({
            "id": u.id,
            "username": u.username,
            "email": u.email,
            "role": u.role.name if u.role else "student",
            "banned": bool(u.banned),
            "created_at": u.created_at,
        })
    return result

@router.get("/count")
def count_users(
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(require_admin),
):
    total = db.query(UserModel).count()
    return {"total": total}

@router.get("/{user_id}", response_model=UserSchema)
def read_user(user_id: int, db: Session = Depends(get_db)):
    db_user = get_user(db, user_id)
    if not db_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User with id={user_id} not found"
        )
    return db_user

@router.put("/{user_id}/ban")
def toggle_user_ban(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(require_admin),
):
    user = db.query(UserModel).filter(UserModel.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.banned = not bool(user.banned)
    db.commit()
    return {"message": "updated", "banned": user.banned}

@router.put("/{user_id}/role")
def change_user_role(
    user_id: int,
    payload: UserRoleUpdate,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(require_admin),
):
    user = db.query(UserModel).filter(UserModel.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    role = db.query(Role).filter(Role.name == payload.role).first()
    if not role:
        raise HTTPException(status_code=400, detail="Role not found")
    user.role_id = role.id
    db.commit()
    return {"message": "updated", "role": role.name}

@router.delete("/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: UserModel = Depends(require_admin),
):
    user = db.query(UserModel).filter(UserModel.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    db.delete(user)
    db.commit()
    return {"message": "deleted"}
