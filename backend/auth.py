from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
import uuid

from database import get_db
from models import User, CashierSession
from config import settings

# Password hashing - using argon2 instead of bcrypt for compatibility
pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")

# OAuth2 scheme
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against its hash"""
    try:
        # Try argon2 hash verification first
        return pwd_context.verify(plain_password, hashed_password)
    except Exception:
        # Fallback for old plaintext passwords (for migration)
        return plain_password == hashed_password


def get_password_hash(password: str) -> str:
    """Hash a password using argon2"""
    return pwd_context.hash(password)


def get_user_by_username(db: Session, username: str) -> Optional[User]:
    return db.query(User).filter(User.username == username).first()


def get_user_by_email(db: Session, email: str) -> Optional[User]:
    return db.query(User).filter(User.email == email).first()


def authenticate_admin(db: Session, email: str, password: str) -> Optional[User]:
    user = get_user_by_email(db, email)
    if not user or not user.is_admin:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user


def authenticate_cashier(db: Session, cashier_name: str, secret_phrase: str) -> Optional[str]:
    """Authenticate cashier and return session token"""
    # Check if there's an active cashier session with matching credentials
    existing_session = db.query(CashierSession).filter(
        CashierSession.cashier_name == cashier_name,
        CashierSession.secret_phrase == secret_phrase,
        CashierSession.is_active == True,
        CashierSession.expires_at > datetime.utcnow()
    ).first()

    if existing_session:
        return existing_session.session_token

    # Check if there's an inactive session with matching credentials (can reactivate)
    inactive_session = db.query(CashierSession).filter(
        CashierSession.cashier_name == cashier_name,
        CashierSession.secret_phrase == secret_phrase
    ).first()

    if not inactive_session:
        return None  # No session found with these credentials

    # Reactivate session with new expiration
    inactive_session.is_active = True
    inactive_session.expires_at = datetime.utcnow() + timedelta(hours=8)
    inactive_session.session_token = str(uuid.uuid4())
    db.commit()

    return inactive_session.session_token


def get_cashier_by_token(db: Session, token: str) -> Optional[str]:
    """Get cashier name from session token"""
    session = db.query(CashierSession).filter(
        CashierSession.session_token == token,
        CashierSession.is_active == True,
        CashierSession.expires_at > datetime.utcnow()
    ).first()

    return session.cashier_name if session else None


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    # First try to decode as JWT (admin)
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        username: str = payload.get("sub")
        user_type: str = payload.get("user_type", "admin")

        if username is None:
            raise credentials_exception

        if user_type == "admin":
            user = get_user_by_username(db, username=username)
            if user is None:
                raise credentials_exception
            return {"type": "admin", "user": user, "cashier_name": None}

    except JWTError:
        # Try cashier session token
        cashier_name = get_cashier_by_token(db, token)
        if cashier_name:
            return {"type": "cashier", "user": None, "cashier_name": cashier_name}

        raise credentials_exception


def get_current_admin_user(current_user_data = Depends(get_current_user)) -> User:
    if current_user_data["type"] != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )

    user = current_user_data["user"]
    if not user.is_active or not user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    return user


def get_current_cashier_or_admin(current_user_data = Depends(get_current_user)):
    """Allow both cashiers and admins to access"""
    if current_user_data["type"] == "admin":
        user = current_user_data["user"]
        if not user.is_active:
            raise HTTPException(status_code=400, detail="Inactive user")
        return current_user_data
    elif current_user_data["type"] == "cashier":
        return current_user_data
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )