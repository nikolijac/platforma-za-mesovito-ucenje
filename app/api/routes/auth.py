from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import verify_password, get_password_hash, create_access_token
from app.db.session import get_db
from app.models.models import User
from app.schemas.user import (
    UserCreate,
    Token,
    User as UserSchema,
    PasswordChange,
    UserLogin,
    UserUpdate,
)
from app.dependencies.auth import get_current_user
from app.crud.user import get_user_by_username, get_user_by_email
from app.crud.crud import get_role_by_name, create_user

router = APIRouter(prefix="/auth", tags=["authentication"])

@router.post("/register", response_model=Token)
async def register(user_data: UserCreate, db: Session = Depends(get_db)):
    """Registracija novog korisnika sa ulogom student."""
    
    # Check if username already exists
    if get_user_by_username(db, user_data.username):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Korisničko ime već postoji"
        )
    
    # Check if email already exists
    if get_user_by_email(db, user_data.email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email adresa već postoji"
        )
    
    # Get student role
    student_role = get_role_by_name(db, "student")
    if not student_role:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Uloga student nije pronađena"
        )
    
    # Create user
    user = create_user(
        db=db,
        username=user_data.username,
        email=user_data.email,
        password_hash=get_password_hash(user_data.password),
        role_id=student_role.id
    )
    
    # Create access token
    access_token = create_access_token(data={"sub": str(user.id)})
    
    return Token(
        access_token=access_token,
        token_type="bearer",
        user=UserSchema.model_validate(user)
    )

@router.post("/login", response_model=Token)
async def login(login_data: UserLogin, db: Session = Depends(get_db)):
    """Prijava korisnika."""

    user = get_user_by_username(db, login_data.username)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Neispravno korisničko ime ili lozinka"
        )
    
    if not verify_password(login_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Neispravno korisničko ime ili lozinka"
        )
    
    if user.banned:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Vaš nalog je blokiran. Obratite se administratoru."
        )
    
    # Create access token
    access_token = create_access_token(data={"sub": str(user.id)})
    
    return Token(
        access_token=access_token,
        token_type="bearer",
        user=UserSchema.model_validate(user)
    )

@router.get("/me", response_model=UserSchema)
async def get_current_user_profile(current_user: User = Depends(get_current_user)):
    """Dohvatanje trenutnog korisnika."""
    return UserSchema.model_validate(current_user)

@router.put("/me", response_model=UserSchema)
async def update_current_user_profile(
    update_data: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Azuriranje osnovnih podataka naloga."""

    updated = False

    if update_data.username and update_data.username != current_user.username:
        existing = get_user_by_username(db, update_data.username)
        if existing and existing.id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Korisnicko ime vec postoji"
            )
        current_user.username = update_data.username
        updated = True

    if update_data.email and update_data.email != current_user.email:
        existing_email = get_user_by_email(db, update_data.email)
        if existing_email and existing_email.id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email adresa vec postoji"
            )
        current_user.email = update_data.email
        updated = True

    if not updated:
        return UserSchema.model_validate(current_user)

    db.commit()
    db.refresh(current_user)

    return UserSchema.model_validate(current_user)

@router.post("/change-password")
async def change_password(
    password_data: PasswordChange,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Promena lozinke."""
    
    if not verify_password(password_data.old_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Neispravna trenutna lozinka"
        )
    
    # Update password
    current_user.password_hash = get_password_hash(password_data.new_password)
    db.commit()
    
    return {"message": "Lozinka je uspešno promenjena"}
