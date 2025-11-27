from datetime import timedelta, datetime
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
import re
import logging
from pydantic import BaseModel

from database import get_db
from models import User
from schemas import Token, AdminLogin, CashierLogin, User as UserSchema, AdminCreate
from auth import (
    authenticate_admin,
    authenticate_cashier,
    create_access_token,
    get_password_hash,
    get_user_by_email,
    get_current_admin_user,
    get_current_cashier_or_admin,
    verify_password
)
from config import settings

# Security tracking
login_attempts = {}
blocked_ips = {}

# Import after router definition to avoid circular imports
try:
    from security_middleware import track_session, check_session_timeout, invalidate_session, log_security_event
except ImportError:
    # Fallback functions if security_middleware is not available
    def track_session(user_id: str, user_type: str):
        pass
    def check_session_timeout(user_id: str, user_type: str) -> bool:
        return False
    def invalidate_session(user_id: str, user_type: str):
        pass
    def log_security_event(event_type: str, details: str, request):
        pass

router = APIRouter()

# Configure logging
logging.basicConfig(level=getattr(logging, settings.LOG_LEVEL))
logger = logging.getLogger(__name__)


class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str


def validate_password(password: str) -> bool:
    """Validate password against security policies"""
    if len(password) < settings.PASSWORD_MIN_LENGTH:
        return False

    if settings.PASSWORD_REQUIRE_UPPERCASE and not re.search(r'[A-Z]', password):
        return False

    if settings.PASSWORD_REQUIRE_LOWERCASE and not re.search(r'[a-z]', password):
        return False

    if settings.PASSWORD_REQUIRE_NUMBERS and not re.search(r'\d', password):
        return False

    if settings.PASSWORD_REQUIRE_SPECIAL and not re.search(r'[!@#$%^&*(),.?":{}|<>]', password):
        return False

    return True


def check_rate_limit(request: Request, identifier: str) -> bool:
    """Check if request is rate limited"""
    client_ip = request.client.host
    current_time = datetime.utcnow()

    # Check if IP is blocked
    if client_ip in blocked_ips:
        if current_time < blocked_ips[client_ip]:
            return False
        else:
            # Unblock IP if lockout period has expired
            del blocked_ips[client_ip]

    # Initialize or update login attempts
    if identifier not in login_attempts:
        login_attempts[identifier] = []

    # Remove attempts older than 1 minute
    login_attempts[identifier] = [
        attempt for attempt in login_attempts[identifier]
        if current_time - attempt < timedelta(minutes=1)
    ]

    # Check if exceeded rate limit
    if len(login_attempts[identifier]) >= settings.RATE_LIMIT_PER_MINUTE:
        return False

    return True


def record_failed_login(request: Request, identifier: str, user_type: str):
    """Record failed login attempt"""
    client_ip = request.client.host
    current_time = datetime.utcnow()

    # Add to login attempts
    if identifier not in login_attempts:
        login_attempts[identifier] = []
    login_attempts[identifier].append(current_time)

    # Check if should block account
    recent_attempts = [
        attempt for attempt in login_attempts[identifier]
        if current_time - attempt < timedelta(minutes=30)
    ]

    if len(recent_attempts) >= settings.MAX_LOGIN_ATTEMPTS:
        # Block IP for lockout duration
        blocked_ips[client_ip] = current_time + timedelta(minutes=settings.ACCOUNT_LOCKOUT_DURATION_MINUTES)

        if settings.LOG_FAILED_LOGINS:
            logger.warning(f"Account locked for {identifier} ({user_type}) from IP {client_ip} after {len(recent_attempts)} failed attempts")

    if settings.LOG_FAILED_LOGINS:
        logger.warning(f"Failed login attempt for {identifier} ({user_type}) from IP {client_ip}")


@router.post("/admin/login", response_model=Token)
def admin_login(admin_data: AdminLogin, request: Request, db: Session = Depends(get_db)):
    """Admin login with email and password"""

    # Rate limiting check
    if not check_rate_limit(request, admin_data.email):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many login attempts. Please try again later."
        )

    user = authenticate_admin(db, admin_data.email, admin_data.password)
    if not user:
        record_failed_login(request, admin_data.email, "admin")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Clear failed attempts on successful login
    if admin_data.email in login_attempts:
        del login_attempts[admin_data.email]

    # Track session for timeout enforcement
    track_session(str(user.id), "admin")

    # Log successful login
    if settings.ENABLE_AUDIT_LOGGING:
        logger.info(f"Successful admin login for {admin_data.email} from IP {request.client.host}")

    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username, "user_type": "admin"},
        expires_delta=access_token_expires
    )
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user_type": "admin"
    }


@router.post("/cashier/login", response_model=Token)
def cashier_login(cashier_data: CashierLogin, request: Request, db: Session = Depends(get_db)):
    """Cashier login with name and secret phrase"""

    # Rate limiting check
    if not check_rate_limit(request, cashier_data.cashier_name):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many login attempts. Please try again later."
        )

    session_token = authenticate_cashier(db, cashier_data.cashier_name, cashier_data.secret_phrase)
    if not session_token:
        record_failed_login(request, cashier_data.cashier_name, "cashier")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid cashier credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Clear failed attempts on successful login
    if cashier_data.cashier_name in login_attempts:
        del login_attempts[cashier_data.cashier_name]

    # Track session for timeout enforcement
    track_session(cashier_data.cashier_name, "cashier")

    # Log successful login
    if settings.ENABLE_AUDIT_LOGGING:
        logger.info(f"Successful cashier login for {cashier_data.cashier_name} from IP {request.client.host}")

    return {
        "access_token": session_token,
        "token_type": "bearer",
        "user_type": "cashier"
    }


@router.get("/me")
def read_current_user(current_user_data = Depends(get_current_cashier_or_admin)):
    """Get current user info (admin or cashier)"""
    if current_user_data["type"] == "admin":
        user = current_user_data["user"]
        return {
            "type": "admin",
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "full_name": user.full_name,
            "is_admin": user.is_admin
        }
    else:
        return {
            "type": "cashier",
            "cashier_name": current_user_data["cashier_name"],
            "username": current_user_data["cashier_name"],
            "full_name": current_user_data["cashier_name"],
            "is_admin": False
        }


@router.post("/admin/create", response_model=UserSchema)
def create_admin_user(
    user: AdminCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    """Create new admin user (only existing admin can do this)"""
    # Check if user already exists
    db_user = get_user_by_email(db, email=user.email)
    if db_user:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    # Validate password against security policies
    if not validate_password(user.password):
        policy_errors = []
        if len(user.password) < settings.PASSWORD_MIN_LENGTH:
            policy_errors.append(f"Password must be at least {settings.PASSWORD_MIN_LENGTH} characters long")
        if settings.PASSWORD_REQUIRE_UPPERCASE and not re.search(r'[A-Z]', user.password):
            policy_errors.append("Password must contain at least one uppercase letter")
        if settings.PASSWORD_REQUIRE_LOWERCASE and not re.search(r'[a-z]', user.password):
            policy_errors.append("Password must contain at least one lowercase letter")
        if settings.PASSWORD_REQUIRE_NUMBERS and not re.search(r'\d', user.password):
            policy_errors.append("Password must contain at least one number")
        if settings.PASSWORD_REQUIRE_SPECIAL and not re.search(r'[!@#$%^&*(),.?":{}|<>]', user.password):
            policy_errors.append("Password must contain at least one special character")

        raise HTTPException(
            status_code=400,
            detail=f"Password does not meet security requirements: {'; '.join(policy_errors)}"
        )

    # Create new admin user
    hashed_password = get_password_hash(user.password)
    db_user = User(
        email=user.email,
        username=user.username,
        full_name=user.full_name,
        hashed_password=hashed_password,
        is_active=True,
        is_admin=True,
        is_cashier=False
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)

    # Log admin creation
    if settings.LOG_SENSITIVE_OPERATIONS:
        logger.info(f"New admin user created: {user.email} by {current_admin.email} from IP {request.client.host}")

    return db_user


@router.post("/change-password")
def change_password(
    password_data: PasswordChangeRequest,
    request: Request,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Change admin password"""
    # Verify current password
    if not verify_password(password_data.current_password, current_user.hashed_password):
        log_security_event("PASSWORD_CHANGE_FAILED", f"Invalid current password for {current_user.email}", request)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect"
        )

    # Validate new password against security policies
    if not validate_password(password_data.new_password):
        policy_errors = []
        if len(password_data.new_password) < settings.PASSWORD_MIN_LENGTH:
            policy_errors.append(f"Password must be at least {settings.PASSWORD_MIN_LENGTH} characters long")
        if settings.PASSWORD_REQUIRE_UPPERCASE and not re.search(r'[A-Z]', password_data.new_password):
            policy_errors.append("Password must contain at least one uppercase letter")
        if settings.PASSWORD_REQUIRE_LOWERCASE and not re.search(r'[a-z]', password_data.new_password):
            policy_errors.append("Password must contain at least one lowercase letter")
        if settings.PASSWORD_REQUIRE_NUMBERS and not re.search(r'\d', password_data.new_password):
            policy_errors.append("Password must contain at least one number")
        if settings.PASSWORD_REQUIRE_SPECIAL and not re.search(r'[!@#$%^&*(),.?":{}|<>]', password_data.new_password):
            policy_errors.append("Password must contain at least one special character")

        raise HTTPException(
            status_code=400,
            detail=f"Password does not meet security requirements: {'; '.join(policy_errors)}"
        )

    # Check if new password is different from current
    if verify_password(password_data.new_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from current password"
        )

    # Update password
    current_user.hashed_password = get_password_hash(password_data.new_password)
    db.commit()

    # Invalidate all sessions for this user
    invalidate_session(str(current_user.id), "admin")

    # Log password change
    if settings.LOG_SENSITIVE_OPERATIONS:
        logger.info(f"Password changed for admin user {current_user.email} from IP {request.client.host}")

    return {"message": "Password changed successfully. Please log in again."}


@router.get("/session-status")
def check_session_status(current_user_data = Depends(get_current_cashier_or_admin)):
    """Check if current session is still valid"""
    user_type = current_user_data["type"]

    if user_type == "admin":
        user_id = str(current_user_data["user"].id)
    else:
        user_id = current_user_data["cashier_name"]

    # Check session timeout
    if check_session_timeout(user_id, user_type):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session has expired. Please log in again."
        )

    return {"status": "active", "message": "Session is valid"}


@router.post("/logout")
def logout(request: Request, current_user_data = Depends(get_current_cashier_or_admin), db: Session = Depends(get_db)):
    """Logout user (deactivate cashier session if cashier)"""
    if current_user_data["type"] == "cashier":
        # Deactivate cashier session
        from models import CashierSession
        db.query(CashierSession).filter(
            CashierSession.cashier_name == current_user_data["cashier_name"],
            CashierSession.is_active == True
        ).update({"is_active": False})
        db.commit()

        # Invalidate session tracking
        invalidate_session(current_user_data["cashier_name"], "cashier")

        # Log cashier logout
        if settings.ENABLE_AUDIT_LOGGING:
            logger.info(f"Cashier logout: {current_user_data['cashier_name']} from IP {request.client.host}")
    else:
        # Invalidate session tracking
        invalidate_session(str(current_user_data["user"].id), "admin")

        # Log admin logout
        if settings.ENABLE_AUDIT_LOGGING:
            logger.info(f"Admin logout: {current_user_data['user'].email} from IP {request.client.host}")

    return {"message": "Logged out successfully"}