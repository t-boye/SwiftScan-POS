from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta

from database import get_db
from models import User, CashierSession
from schemas import (
    CashierCreate,
    CashierSessionCreate,
    CashierUpdate,
    CashierSessionResponse,
    User as UserSchema
)
from auth import get_current_admin_user, get_password_hash
import secrets
import string

router = APIRouter()


def generate_secret_phrase(length: int = 8) -> str:
    """Generate a simple secret phrase for cashier login"""
    words = ["apple", "blue", "car", "dog", "easy", "fast", "good", "happy", "ice", "joy"]
    return "-".join(secrets.choice(words) for _ in range(2)) + str(secrets.randbelow(100))


@router.post("/cashiers", response_model=CashierSessionResponse)
def create_cashier_session(
    cashier_data: CashierSessionCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    """Create a new cashier session (admin only)"""

    # Check if cashier name already has an active session
    existing_session = db.query(CashierSession).filter(
        CashierSession.cashier_name == cashier_data.cashier_name,
        CashierSession.is_active == True
    ).first()

    if existing_session:
        raise HTTPException(
            status_code=400,
            detail="Cashier already has an active session"
        )

    # Generate secret phrase if not provided
    secret_phrase = cashier_data.secret_phrase or generate_secret_phrase()

    # Create session token
    session_token = secrets.token_urlsafe(32)

    # Set expiration time (default 8 hours)
    expires_at = datetime.utcnow() + timedelta(hours=8)

    # Create cashier session
    cashier_session = CashierSession(
        cashier_name=cashier_data.cashier_name,
        secret_phrase=secret_phrase,
        session_token=session_token,
        expires_at=expires_at,
        is_active=True
    )

    db.add(cashier_session)
    db.commit()
    db.refresh(cashier_session)

    return {
        "id": cashier_session.id,
        "cashier_name": cashier_session.cashier_name,
        "secret_phrase": cashier_session.secret_phrase,
        "is_active": cashier_session.is_active,
        "created_at": cashier_session.created_at,
        "expires_at": cashier_session.expires_at
    }


@router.get("/cashiers", response_model=List[CashierSessionResponse])
def list_cashiers(
    active_only: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    """List all cashier sessions (admin only)"""
    query = db.query(CashierSession)

    if active_only is not None:
        query = query.filter(CashierSession.is_active == active_only)

    sessions = query.order_by(CashierSession.created_at.desc()).all()

    return [
        {
            "id": session.id,
            "cashier_name": session.cashier_name,
            "secret_phrase": session.secret_phrase,
            "is_active": session.is_active,
            "created_at": session.created_at,
            "expires_at": session.expires_at
        }
        for session in sessions
    ]


@router.patch("/cashiers/{cashier_id}")
def update_cashier_session(
    cashier_id: int,
    update_data: CashierUpdate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    """Update cashier session (admin only)"""
    session = db.query(CashierSession).filter(CashierSession.id == cashier_id).first()

    if not session:
        raise HTTPException(status_code=404, detail="Cashier session not found")

    # Update fields
    if update_data.cashier_name is not None:
        session.cashier_name = update_data.cashier_name

    if update_data.secret_phrase is not None:
        session.secret_phrase = update_data.secret_phrase

    if update_data.is_active is not None:
        session.is_active = update_data.is_active

    if update_data.extend_hours is not None:
        session.expires_at = datetime.utcnow() + timedelta(hours=update_data.extend_hours)

    db.commit()
    db.refresh(session)

    return {
        "id": session.id,
        "cashier_name": session.cashier_name,
        "secret_phrase": session.secret_phrase,
        "is_active": session.is_active,
        "created_at": session.created_at,
        "expires_at": session.expires_at
    }


@router.delete("/cashiers/{cashier_id}")
def delete_cashier_session(
    cashier_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    """Delete/deactivate cashier session (admin only)"""
    session = db.query(CashierSession).filter(CashierSession.id == cashier_id).first()

    if not session:
        raise HTTPException(status_code=404, detail="Cashier session not found")

    # Deactivate instead of deleting to maintain transaction history
    session.is_active = False
    db.commit()

    return {"message": "Cashier session deactivated successfully"}


@router.post("/cashiers/{cashier_id}/regenerate-phrase")
def regenerate_secret_phrase(
    cashier_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    """Regenerate secret phrase for cashier (admin only)"""
    session = db.query(CashierSession).filter(CashierSession.id == cashier_id).first()

    if not session:
        raise HTTPException(status_code=404, detail="Cashier session not found")

    # Generate new secret phrase
    session.secret_phrase = generate_secret_phrase()
    db.commit()

    return {
        "message": "Secret phrase regenerated successfully",
        "new_secret_phrase": session.secret_phrase
    }


@router.get("/cashiers/stats")
def get_cashier_stats(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    """Get cashier statistics (admin only)"""
    from models import Transaction
    from sqlalchemy import func, and_
    from datetime import date

    # Total active cashiers
    active_cashiers = db.query(CashierSession).filter(CashierSession.is_active == True).count()

    # Total transactions by cashiers today
    today = date.today()
    cashier_transactions_today = db.query(Transaction).filter(
        and_(
            Transaction.cashier_name.isnot(None),
            func.date(Transaction.created_at) == today
        )
    ).count()

    # Top performing cashiers this month
    from sqlalchemy import extract
    current_month = datetime.now().month
    current_year = datetime.now().year

    top_cashiers = db.query(
        Transaction.cashier_name,
        func.count(Transaction.id).label('transaction_count'),
        func.sum(Transaction.total_amount).label('total_sales')
    ).filter(
        and_(
            Transaction.cashier_name.isnot(None),
            extract('month', Transaction.created_at) == current_month,
            extract('year', Transaction.created_at) == current_year
        )
    ).group_by(Transaction.cashier_name).order_by(
        func.sum(Transaction.total_amount).desc()
    ).limit(5).all()

    return {
        "active_cashiers": active_cashiers,
        "transactions_today": cashier_transactions_today,
        "top_performers": [
            {
                "cashier_name": cashier.cashier_name,
                "transaction_count": cashier.transaction_count,
                "total_sales": float(cashier.total_sales or 0)
            }
            for cashier in top_cashiers
        ]
    }