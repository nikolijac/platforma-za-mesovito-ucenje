from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

# Base user schema
class UserBase(BaseModel):
    username: str
    email: EmailStr

# User creation
class UserCreate(UserBase):
    password: str

# User update
class UserUpdate(BaseModel):
    username: Optional[str] = None
    email: Optional[EmailStr] = None

# Password change
class PasswordChange(BaseModel):
    old_password: str
    new_password: str

# Role schema
class RoleBase(BaseModel):
    name: str

class Role(RoleBase):
    id: int

    class Config:
        from_attributes = True

# User response schemas
class User(UserBase):
    id: int
    role_id: int
    banned: bool
    created_at: datetime
    role: Role

    class Config:
        from_attributes = True

class UserSimple(BaseModel):
    id: int
    username: str
    email: str
    role: str
    banned: bool
    created_at: datetime

    class Config:
        from_attributes = True

# Authentication schemas
class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: User

# Admin user management
class UserRoleUpdate(BaseModel):
    role: str

class UserBanUpdate(BaseModel):
    banned: bool
