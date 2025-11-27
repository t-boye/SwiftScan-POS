from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime
from decimal import Decimal


# User schemas
class UserBase(BaseModel):
    username: str
    full_name: Optional[str] = None
    is_active: bool = True


class AdminCreate(BaseModel):
    email: EmailStr
    username: str
    password: str
    full_name: Optional[str] = None


class CashierCreate(BaseModel):
    cashier_name: str
    full_name: Optional[str] = None


class User(UserBase):
    id: int
    email: Optional[str] = None
    is_admin: bool
    is_cashier: bool
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


# Cashier Session schemas
class CashierLogin(BaseModel):
    cashier_name: str
    secret_phrase: str


class CashierSessionCreate(BaseModel):
    cashier_name: str
    secret_phrase: Optional[str] = None  # Auto-generated if not provided


class CashierSessionResponse(BaseModel):
    id: int
    cashier_name: str
    secret_phrase: str
    is_active: bool
    created_at: datetime
    expires_at: datetime

    class Config:
        from_attributes = True


class CashierUpdate(BaseModel):
    cashier_name: Optional[str] = None
    secret_phrase: Optional[str] = None
    is_active: Optional[bool] = None
    extend_hours: Optional[int] = None  # Extend session by X hours


class CashierSession(BaseModel):
    id: int
    cashier_name: str
    session_token: str
    is_active: bool
    created_at: datetime
    expires_at: datetime

    class Config:
        from_attributes = True


# Authentication schemas
class Token(BaseModel):
    access_token: str
    token_type: str
    user_type: str  # 'admin' or 'cashier'


class TokenData(BaseModel):
    username: Optional[str] = None
    user_type: Optional[str] = None


class AdminLogin(BaseModel):
    email: EmailStr
    password: str


# Category schemas
class CategoryBase(BaseModel):
    name: str
    description: Optional[str] = None


class CategoryCreate(CategoryBase):
    pass


class Category(CategoryBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# Product schemas
class ProductBase(BaseModel):
    name: str
    description: Optional[str] = None
    sku: str
    barcode: Optional[str] = None
    price: Decimal
    cost_price: Optional[Decimal] = None
    quantity_in_stock: int = 0
    minimum_stock_level: int = 0
    category_id: Optional[int] = None
    is_active: bool = True


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[Decimal] = None
    cost_price: Optional[Decimal] = None
    quantity_in_stock: Optional[int] = None
    minimum_stock_level: Optional[int] = None
    category_id: Optional[int] = None
    is_active: Optional[bool] = None


class Product(ProductBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime]
    category: Optional[Category] = None

    class Config:
        from_attributes = True


# Transaction schemas
class TransactionItemBase(BaseModel):
    product_id: int
    quantity: int
    unit_price: Decimal


class TransactionItemCreate(TransactionItemBase):
    pass


class TransactionItem(TransactionItemBase):
    id: int
    total_price: Decimal
    product: Product

    class Config:
        from_attributes = True


class TransactionBase(BaseModel):
    total_amount: Decimal
    tax_amount: Decimal = Decimal('0.00')
    discount_amount: Decimal = Decimal('0.00')
    discount_type: Optional[str] = None
    payment_method: str
    transaction_type: Optional[str] = None
    receipt_type: Optional[str] = None
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    notes: Optional[str] = None


class TransactionCreate(TransactionBase):
    items: List[TransactionItemCreate]


class Transaction(TransactionBase):
    id: int
    transaction_number: str
    user_id: Optional[int] = None
    cashier_name: Optional[str] = None
    payment_status: str
    created_at: datetime
    items: List[TransactionItem]
    user: Optional[User] = None

    class Config:
        from_attributes = True


# Inventory schemas
class InventoryMovementBase(BaseModel):
    product_id: int
    movement_type: str
    quantity: int
    reference_type: Optional[str] = None
    reference_id: Optional[int] = None
    notes: Optional[str] = None


class InventoryMovementCreate(InventoryMovementBase):
    pass


class InventoryMovement(InventoryMovementBase):
    id: int
    created_at: datetime
    product: Product

    class Config:
        from_attributes = True


# System Settings schemas
class SystemSettingsBase(BaseModel):
    key: str
    value: Optional[str] = None
    description: Optional[str] = None


class SystemSettingsCreate(SystemSettingsBase):
    pass


class SystemSettings(SystemSettingsBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


# Dashboard schemas
class DashboardStats(BaseModel):
    total_sales_today: Decimal
    total_transactions_today: int
    total_products: int
    low_stock_products: int
    total_revenue_this_month: Decimal