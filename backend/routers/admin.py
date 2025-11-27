from typing import List, Optional
from datetime import datetime, date, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, and_
from decimal import Decimal
import io
import csv

from database import get_db
from models import Transaction, TransactionItem, Product, User, InventoryMovement
from schemas import DashboardStats, User as UserSchema, InventoryMovement as InventoryMovementSchema
from auth import get_current_admin_user

router = APIRouter()


@router.get("/dashboard", response_model=DashboardStats)
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    today = date.today()
    start_of_month = today.replace(day=1)

    # Today's sales
    today_sales = db.query(
        func.count(Transaction.id).label("count"),
        func.coalesce(func.sum(Transaction.total_amount), 0).label("total")
    ).filter(
        func.date(Transaction.created_at) == today,
        Transaction.payment_status == "completed"
    ).first()

    # This month's revenue
    month_revenue = db.query(
        func.coalesce(func.sum(Transaction.total_amount), 0).label("total")
    ).filter(
        func.date(Transaction.created_at) >= start_of_month,
        Transaction.payment_status == "completed"
    ).scalar()

    # Total products
    total_products = db.query(func.count(Product.id)).filter(Product.is_active == True).scalar()

    # Low stock products
    low_stock_count = db.query(func.count(Product.id)).filter(
        Product.quantity_in_stock <= Product.minimum_stock_level,
        Product.is_active == True
    ).scalar()

    return DashboardStats(
        total_sales_today=Decimal(str(today_sales.total)),
        total_transactions_today=today_sales.count,
        total_products=total_products,
        low_stock_products=low_stock_count,
        total_revenue_this_month=Decimal(str(month_revenue))
    )


@router.get("/users", response_model=List[UserSchema])
def get_all_users(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    return db.query(User).offset(skip).limit(limit).all()


@router.get("/sales-report")
def get_sales_report(
    start_date: date,
    end_date: date,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    # Daily sales breakdown
    daily_sales = db.query(
        func.date(Transaction.created_at).label("date"),
        func.count(Transaction.id).label("transaction_count"),
        func.sum(Transaction.total_amount).label("total_sales"),
        func.avg(Transaction.total_amount).label("average_sale")
    ).filter(
        and_(
            func.date(Transaction.created_at) >= start_date,
            func.date(Transaction.created_at) <= end_date,
            Transaction.payment_status == "completed"
        )
    ).group_by(func.date(Transaction.created_at)).all()

    # Payment method breakdown
    payment_methods = db.query(
        Transaction.payment_method,
        func.count(Transaction.id).label("count"),
        func.sum(Transaction.total_amount).label("total")
    ).filter(
        and_(
            func.date(Transaction.created_at) >= start_date,
            func.date(Transaction.created_at) <= end_date,
            Transaction.payment_status == "completed"
        )
    ).group_by(Transaction.payment_method).all()

    # Top selling products
    top_products = db.query(
        Product.name,
        Product.sku,
        func.sum(TransactionItem.quantity).label("total_sold"),
        func.sum(TransactionItem.total_price).label("total_revenue")
    ).join(
        TransactionItem, Product.id == TransactionItem.product_id
    ).join(
        Transaction, TransactionItem.transaction_id == Transaction.id
    ).filter(
        and_(
            func.date(Transaction.created_at) >= start_date,
            func.date(Transaction.created_at) <= end_date,
            Transaction.payment_status == "completed"
        )
    ).group_by(Product.id, Product.name, Product.sku).order_by(
        desc(func.sum(TransactionItem.quantity))
    ).limit(10).all()

    return {
        "period": {
            "start_date": start_date,
            "end_date": end_date
        },
        "daily_sales": [
            {
                "date": str(day.date),
                "transaction_count": day.transaction_count,
                "total_sales": float(day.total_sales or 0),
                "average_sale": float(day.average_sale or 0)
            }
            for day in daily_sales
        ],
        "payment_methods": [
            {
                "method": method.payment_method,
                "count": method.count,
                "total": float(method.total or 0)
            }
            for method in payment_methods
        ],
        "top_products": [
            {
                "name": product.name,
                "sku": product.sku,
                "total_sold": product.total_sold,
                "total_revenue": float(product.total_revenue or 0)
            }
            for product in top_products
        ]
    }


@router.get("/inventory-report")
def get_inventory_report(
    low_stock_only: bool = False,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    query = db.query(Product).filter(Product.is_active == True)

    if low_stock_only:
        query = query.filter(Product.quantity_in_stock <= Product.minimum_stock_level)

    products = query.all()

    total_inventory_value = sum(
        float(product.quantity_in_stock * (product.cost_price or product.price))
        for product in products
    )

    return {
        "total_products": len(products),
        "total_inventory_value": total_inventory_value,
        "products": [
            {
                "id": product.id,
                "name": product.name,
                "sku": product.sku,
                "current_stock": product.quantity_in_stock,
                "minimum_level": product.minimum_stock_level,
                "value": float(product.quantity_in_stock * (product.cost_price or product.price)),
                "status": "low_stock" if product.quantity_in_stock <= product.minimum_stock_level else "normal"
            }
            for product in products
        ]
    }


@router.get("/inventory-movements", response_model=List[InventoryMovementSchema])
def get_inventory_movements(
    product_id: Optional[int] = None,
    movement_type: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    query = db.query(InventoryMovement)

    if product_id:
        query = query.filter(InventoryMovement.product_id == product_id)

    if movement_type:
        query = query.filter(InventoryMovement.movement_type == movement_type)

    if start_date:
        query = query.filter(func.date(InventoryMovement.created_at) >= start_date)

    if end_date:
        query = query.filter(func.date(InventoryMovement.created_at) <= end_date)

    return query.order_by(desc(InventoryMovement.created_at)).offset(skip).limit(limit).all()


@router.post("/inventory-adjustment")
def create_inventory_adjustment(
    product_id: int,
    quantity_change: int,
    reason: str,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    # Update product stock
    old_quantity = product.quantity_in_stock
    product.quantity_in_stock += quantity_change

    if product.quantity_in_stock < 0:
        raise HTTPException(status_code=400, detail="Cannot have negative stock")

    # Create inventory movement record
    movement = InventoryMovement(
        product_id=product_id,
        movement_type="adjustment",
        quantity=abs(quantity_change),
        reference_type="manual_adjustment",
        notes=f"Manual adjustment by {current_admin.username}: {reason}"
    )
    db.add(movement)

    db.commit()

    return {
        "message": "Inventory adjusted successfully",
        "product_id": product_id,
        "old_quantity": old_quantity,
        "new_quantity": product.quantity_in_stock,
        "adjustment": quantity_change
    }


@router.get("/export/transactions")
def export_transactions(
    start_date: date,
    end_date: date,
    format: str = "csv",
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user)
):
    transactions = db.query(Transaction).filter(
        and_(
            func.date(Transaction.created_at) >= start_date,
            func.date(Transaction.created_at) <= end_date
        )
    ).all()

    if format.lower() == "csv":
        output = io.StringIO()
        writer = csv.writer(output)

        # Write header
        writer.writerow([
            "Transaction Number", "Date", "User", "Customer", "Total Amount",
            "Tax Amount", "Discount Amount", "Payment Method", "Status"
        ])

        # Write data
        for transaction in transactions:
            writer.writerow([
                transaction.transaction_number,
                transaction.created_at.strftime("%Y-%m-%d %H:%M:%S"),
                transaction.user.username if transaction.user else "",
                transaction.customer_name or "",
                float(transaction.total_amount),
                float(transaction.tax_amount),
                float(transaction.discount_amount),
                transaction.payment_method,
                transaction.payment_status
            ])

        output.seek(0)
        return {
            "filename": f"transactions_{start_date}_{end_date}.csv",
            "content": output.getvalue(),
            "content_type": "text/csv"
        }

    raise HTTPException(status_code=400, detail="Unsupported export format")