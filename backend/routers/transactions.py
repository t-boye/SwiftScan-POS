from typing import List, Optional
from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from decimal import Decimal
import uuid

from database import get_db
from models import Transaction, TransactionItem, Product, InventoryMovement, User
from schemas import Transaction as TransactionSchema, TransactionCreate
from auth import get_current_cashier_or_admin, get_current_admin_user

router = APIRouter()


def generate_transaction_number() -> str:
    """Generate a unique transaction number"""
    timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
    random_part = str(uuid.uuid4())[:8].upper()
    return f"TXN-{timestamp}-{random_part}"


@router.post("/", response_model=TransactionSchema)
def create_transaction(
    transaction: TransactionCreate,
    db: Session = Depends(get_db),
    current_user_data = Depends(get_current_cashier_or_admin)
):
    # Validate that all products exist and have sufficient stock
    for item in transaction.items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if not product:
            raise HTTPException(
                status_code=404,
                detail=f"Product with ID {item.product_id} not found"
            )
        if not product.is_active:
            raise HTTPException(
                status_code=400,
                detail=f"Product {product.name} is not active"
            )
        if product.quantity_in_stock < item.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient stock for {product.name}. Available: {product.quantity_in_stock}, Requested: {item.quantity}"
            )

    # Create transaction
    if current_user_data["type"] == "admin":
        user_id = current_user_data["user"].id
        cashier_name = None
    else:
        user_id = None
        cashier_name = current_user_data["cashier_name"]

    db_transaction = Transaction(
        transaction_number=generate_transaction_number(),
        user_id=user_id,
        cashier_name=cashier_name,
        total_amount=transaction.total_amount,
        tax_amount=transaction.tax_amount,
        discount_amount=transaction.discount_amount,
        discount_type=transaction.discount_type,
        payment_method=transaction.payment_method,
        transaction_type=transaction.transaction_type,
        receipt_type=transaction.receipt_type,
        customer_name=transaction.customer_name,
        customer_phone=transaction.customer_phone,
        notes=transaction.notes,
        payment_status="completed"
    )
    db.add(db_transaction)
    db.flush()  # Get the transaction ID

    # Create transaction items and update inventory
    for item in transaction.items:
        # Create transaction item
        total_price = item.quantity * item.unit_price
        db_item = TransactionItem(
            transaction_id=db_transaction.id,
            product_id=item.product_id,
            quantity=item.quantity,
            unit_price=item.unit_price,
            total_price=total_price
        )
        db.add(db_item)

        # Update product stock
        product = db.query(Product).filter(Product.id == item.product_id).first()
        product.quantity_in_stock -= item.quantity

        # Create inventory movement record
        movement = InventoryMovement(
            product_id=item.product_id,
            movement_type="out",
            quantity=item.quantity,
            reference_type="sale",
            reference_id=db_transaction.id,
            notes=f"Sale - Transaction {db_transaction.transaction_number}"
        )
        db.add(movement)

    db.commit()
    db.refresh(db_transaction)
    return db_transaction


@router.get("/", response_model=List[TransactionSchema])
def get_transactions(
    skip: int = 0,
    limit: int = 100,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    payment_method: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user_data = Depends(get_current_cashier_or_admin)
):
    query = db.query(Transaction)

    # If not admin, only show own transactions
    if current_user_data["type"] == "cashier":
        query = query.filter(Transaction.cashier_name == current_user_data["cashier_name"])
    elif current_user_data["type"] == "admin" and current_user_data["user"]:
        # Admin can see all transactions, no filter needed
        pass

    if start_date:
        query = query.filter(func.date(Transaction.created_at) >= start_date)

    if end_date:
        query = query.filter(func.date(Transaction.created_at) <= end_date)

    if payment_method:
        query = query.filter(Transaction.payment_method == payment_method)

    return query.order_by(Transaction.created_at.desc()).offset(skip).limit(limit).all()


@router.get("/{transaction_id}", response_model=TransactionSchema)
def get_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    current_user_data = Depends(get_current_cashier_or_admin)
):
    query = db.query(Transaction).filter(Transaction.id == transaction_id)

    # If cashier, only show own transactions
    if current_user_data["type"] == "cashier":
        query = query.filter(Transaction.cashier_name == current_user_data["cashier_name"])

    transaction = query.first()
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")

    return transaction


@router.get("/number/{transaction_number}", response_model=TransactionSchema)
def get_transaction_by_number(
    transaction_number: str,
    db: Session = Depends(get_db),
    current_user_data = Depends(get_current_cashier_or_admin)
):
    query = db.query(Transaction).filter(Transaction.transaction_number == transaction_number)

    # If cashier, only show own transactions
    if current_user_data["type"] == "cashier":
        query = query.filter(Transaction.cashier_name == current_user_data["cashier_name"])

    transaction = query.first()
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")

    return transaction


@router.put("/{transaction_id}/cancel")
def cancel_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    transaction = db.query(Transaction).filter(Transaction.id == transaction_id).first()
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")

    if transaction.payment_status == "cancelled":
        raise HTTPException(status_code=400, detail="Transaction already cancelled")

    # Restore inventory
    for item in transaction.items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if product:
            product.quantity_in_stock += item.quantity

            # Create inventory movement record
            movement = InventoryMovement(
                product_id=item.product_id,
                movement_type="in",
                quantity=item.quantity,
                reference_type="return",
                reference_id=transaction.id,
                notes=f"Return - Cancelled Transaction {transaction.transaction_number}"
            )
            db.add(movement)

    # Update transaction status
    transaction.payment_status = "cancelled"
    db.commit()

    return {"message": "Transaction cancelled successfully"}


@router.get("/stats/daily")
def get_daily_stats(
    target_date: Optional[date] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    if not target_date:
        target_date = date.today()

    # Get daily stats
    stats = db.query(
        func.count(Transaction.id).label("total_transactions"),
        func.sum(Transaction.total_amount).label("total_sales"),
        func.avg(Transaction.total_amount).label("average_sale")
    ).filter(
        func.date(Transaction.created_at) == target_date,
        Transaction.payment_status == "completed"
    ).first()

    return {
        "date": target_date,
        "total_transactions": stats.total_transactions or 0,
        "total_sales": float(stats.total_sales or 0),
        "average_sale": float(stats.average_sale or 0)
    }