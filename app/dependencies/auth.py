from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from typing import List

from app.core.security import verify_token
from app.db.session import get_db
from app.models.models import User, Role
from app.crud.user import get_user

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")

async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> User:
    print(token)
    """Get current authenticated user from JWT token."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Neispravni pristupni token",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    payload = verify_token(token)
    print(payload)
    if payload is None:
        raise credentials_exception
    
    user_sub = payload.get("sub")
    if user_sub is None:
        raise credentials_exception
    try:
        user_id = int(user_sub)
    except (TypeError, ValueError):
        raise credentials_exception
    
    user = get_user(db, user_id)
    if user is None:
        raise credentials_exception
    print(user)
    return user

def require_role(roles: List[str]):
    """Dependency to require specific user roles."""
    def role_checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role.name not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Nedovoljna prava za pristup ovom resursu"
            )
        return current_user
    return role_checker

def require_not_banned():
    """Dependency to ensure user is not banned."""
    def ban_checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.banned:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Vaš nalog je blokiran. Obratite se administratoru."
            )
        return current_user
    return ban_checker


require_student = require_role(["student", "teacher", "admin"])
require_teacher = require_role(["teacher", "admin"])
require_admin = require_role(["admin"])
