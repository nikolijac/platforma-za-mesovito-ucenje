from sqlalchemy.orm import Session
from passlib.context import CryptContext
from datetime import datetime, timedelta
import jwt

from app.models.models import User, StudentProgLang
from app.schemas.user import UserCreate
from app.core.config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def get_user_by_username(db: Session, username: str) -> User | None:
    return db.query(User).filter(User.username == username).first()

def get_user(db: Session, user_id: int) -> User | None:
    return db.query(User).filter_by(id=user_id).first()

def get_user_by_email(db: Session, email: str) -> User | None:
    return db.query(User).filter(User.email == email).first()

def create_user(db: Session, user_in: UserCreate) -> User | None:
    hashed = pwd_context.hash(user_in.password)
    default_role_id = 3
    user = User(username=user_in.username, email=user_in.email, password_hash=hashed, role_id=default_role_id)
    db.add(user); db.commit(); db.refresh(user)

    default_lang_id = 1
    assoc = StudentProgLang(student_id=user.id, prog_lang_id=default_lang_id)
    db.add(assoc)
    db.commit()

    db.refresh(user)
    return user

def authenticate_user(db: Session, username: str, password: str) -> User | None:
    user = get_user_by_username(db, username)
    if not user or not pwd_context.verify(password, user.password_hash):
        return None
    return user

def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
