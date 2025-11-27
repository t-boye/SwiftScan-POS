"""
Security middleware for SwiftScan POS
Handles session timeouts, security headers, and request validation
"""
from fastapi import HTTPException, Request, Response
from fastapi.middleware.base import BaseHTTPMiddleware
from datetime import datetime, timedelta
import logging
from config import settings

logger = logging.getLogger(__name__)

# In-memory session tracking (in production, use Redis or database)
active_sessions = {}

class SecurityMiddleware(BaseHTTPMiddleware):
    """
    Security middleware to enforce session timeouts and security policies
    """

    async def dispatch(self, request: Request, call_next):
        # Add security headers
        response = await call_next(request)

        # Security headers
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"

        # CORS headers (handled by FastAPI CORS middleware, but adding for completeness)
        if settings.ENV == "development":
            response.headers["Access-Control-Allow-Origin"] = "*"

        return response


def track_session(user_id: str, user_type: str):
    """Track active session for timeout enforcement"""
    session_key = f"{user_type}_{user_id}"
    active_sessions[session_key] = {
        "last_activity": datetime.utcnow(),
        "user_type": user_type,
        "user_id": user_id
    }


def check_session_timeout(user_id: str, user_type: str) -> bool:
    """Check if session has timed out"""
    session_key = f"{user_type}_{user_id}"

    if session_key not in active_sessions:
        return True  # Session not found, consider as timed out

    session = active_sessions[session_key]
    timeout_minutes = settings.SESSION_TIMEOUT_MINUTES

    # Different timeout for cashiers
    if user_type == "cashier":
        timeout_minutes = settings.CASHIER_SESSION_EXPIRE_MINUTES

    if datetime.utcnow() - session["last_activity"] > timedelta(minutes=timeout_minutes):
        # Session has timed out
        del active_sessions[session_key]
        logger.info(f"Session timeout for {user_type} {user_id}")
        return True

    # Update last activity
    session["last_activity"] = datetime.utcnow()
    return False


def invalidate_session(user_id: str, user_type: str):
    """Invalidate a specific session"""
    session_key = f"{user_type}_{user_id}"
    if session_key in active_sessions:
        del active_sessions[session_key]
        logger.info(f"Session invalidated for {user_type} {user_id}")


def cleanup_expired_sessions():
    """Clean up expired sessions (call this periodically)"""
    current_time = datetime.utcnow()
    expired_sessions = []

    for session_key, session_data in active_sessions.items():
        user_type = session_data["user_type"]
        timeout_minutes = settings.SESSION_TIMEOUT_MINUTES

        if user_type == "cashier":
            timeout_minutes = settings.CASHIER_SESSION_EXPIRE_MINUTES

        if current_time - session_data["last_activity"] > timedelta(minutes=timeout_minutes):
            expired_sessions.append(session_key)

    for session_key in expired_sessions:
        del active_sessions[session_key]
        logger.info(f"Cleaned up expired session: {session_key}")


def validate_ip_access(client_ip: str) -> bool:
    """Validate IP access (can be extended for IP whitelisting)"""
    # For now, just basic validation
    # In production, you might want to implement IP whitelisting
    if not client_ip or client_ip == "testclient":
        return True  # Allow test clients

    # Add any IP blocking logic here
    return True


def log_security_event(event_type: str, details: str, request: Request):
    """Log security events for audit"""
    if settings.ENABLE_AUDIT_LOGGING:
        client_ip = getattr(request.client, 'host', 'unknown') if hasattr(request, 'client') else 'unknown'
        logger.warning(f"SECURITY EVENT - {event_type}: {details} from IP {client_ip}")