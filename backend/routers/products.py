from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from database import get_db
from models import Product, Category
from schemas import Product as ProductSchema, ProductCreate, ProductUpdate, Category as CategorySchema, CategoryCreate
from auth import get_current_cashier_or_admin, get_current_admin_user

router = APIRouter()


# Category endpoints
@router.post("/categories", response_model=CategorySchema)
def create_category(
    category: CategoryCreate,
    db: Session = Depends(get_db),
    current_user_data = Depends(get_current_cashier_or_admin)
):
    """Create category - both cashiers and admins can do this"""
    db_category = Category(**category.dict())
    db.add(db_category)
    db.commit()
    db.refresh(db_category)
    return db_category


@router.get("/categories", response_model=List[CategorySchema])
def get_categories(
    db: Session = Depends(get_db),
    current_user_data = Depends(get_current_cashier_or_admin)
):
    """Get categories - both cashiers and admins can access"""
    return db.query(Category).all()


# Product endpoints
@router.post("/", response_model=ProductSchema)
def create_product(
    product: ProductCreate,
    db: Session = Depends(get_db),
    current_user_data = Depends(get_current_cashier_or_admin)
):
    """Create product - both cashiers and admins can add products"""
    # Check if SKU already exists
    existing_product = db.query(Product).filter(Product.sku == product.sku).first()
    if existing_product:
        raise HTTPException(status_code=400, detail="SKU already exists")

    db_product = Product(**product.dict())
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product


@router.get("/", response_model=List[ProductSchema])
def get_products(
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = None,
    category_id: Optional[int] = None,
    active_only: bool = True,
    db: Session = Depends(get_db),
    current_user_data = Depends(get_current_cashier_or_admin)
):
    """Get products - both cashiers and admins can access"""
    query = db.query(Product)

    if active_only:
        query = query.filter(Product.is_active == True)

    if category_id:
        query = query.filter(Product.category_id == category_id)

    if search:
        query = query.filter(
            or_(
                Product.name.contains(search),
                Product.sku.contains(search),
                Product.barcode.contains(search)
            )
        )

    return query.offset(skip).limit(limit).all()


@router.get("/{product_id}", response_model=ProductSchema)
def get_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user_data = Depends(get_current_cashier_or_admin)
):
    """Get single product - both cashiers and admins can access"""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.put("/{product_id}", response_model=ProductSchema)
def update_product(
    product_id: int,
    product_update: ProductUpdate,
    db: Session = Depends(get_db),
    current_user_data = Depends(get_current_cashier_or_admin)
):
    """Update product - both cashiers and admins can update"""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    update_data = product_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(product, field, value)

    db.commit()
    db.refresh(product)
    return product


@router.delete("/{product_id}")
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin_user)
):
    """Delete product - only admins can delete"""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    # Soft delete - just mark as inactive
    product.is_active = False
    db.commit()

    return {"message": "Product deleted successfully"}


@router.get("/low-stock/alert")
def get_low_stock_products(
    db: Session = Depends(get_db),
    current_user_data = Depends(get_current_cashier_or_admin)
):
    """Get low stock alert - both cashiers and admins can access"""
    products = db.query(Product).filter(
        Product.quantity_in_stock <= Product.minimum_stock_level,
        Product.is_active == True
    ).all()

    return {
        "count": len(products),
        "products": products
    }