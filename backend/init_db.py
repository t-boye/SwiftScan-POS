"""
Database initialization script for SwiftScan POS
Creates test users and sample data for development
"""
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from database import SessionLocal, create_tables
from models import User, CashierSession, Category, Product, SystemSettings
from auth import get_password_hash
from config import settings
from decimal import Decimal
import uuid


def init_database():
    """Initialize the database with default data"""
    # Create tables
    create_tables()

    db = SessionLocal()

    try:
        # Check if admin user already exists
        admin_user = db.query(User).filter(User.email == settings.ADMIN_EMAIL).first()

        if not admin_user:
            # Create default admin user
            admin_user = User(
                email=settings.ADMIN_EMAIL,
                username="admin",
                full_name="System Administrator",
                hashed_password=get_password_hash(settings.ADMIN_PASSWORD),
                is_active=True,
                is_admin=True,
                is_cashier=False
            )
            db.add(admin_user)
            print(f"Created admin user: {settings.ADMIN_EMAIL}")

        # Create test cashier sessions
        cashier_data = [
            {"name": "john_cashier", "phrase": "apple-tree-123"},
            {"name": "jane_cashier", "phrase": "blue-moon-456"},
            {"name": "mike_cashier", "phrase": "green-star-789"}
        ]

        for cashier in cashier_data:
            existing_cashier = db.query(CashierSession).filter(
                CashierSession.cashier_name == cashier["name"]
            ).first()

            if not existing_cashier:
                session = CashierSession(
                    cashier_name=cashier["name"],
                    secret_phrase=cashier["phrase"],
                    session_token=str(uuid.uuid4()),
                    is_active=True,
                    expires_at=datetime.utcnow() + timedelta(hours=8)
                )
                db.add(session)
                print(f"Created cashier: {cashier['name']} with phrase: {cashier['phrase']}")

        # Create default categories
        categories = [
            {"name": "Electronics", "description": "Electronic items and gadgets"},
            {"name": "Groceries", "description": "Food and grocery items"},
            {"name": "Clothing", "description": "Apparel and accessories"},
            {"name": "Books", "description": "Books and publications"},
            {"name": "Home & Garden", "description": "Home and garden items"}
        ]

        for cat_data in categories:
            existing_cat = db.query(Category).filter(Category.name == cat_data["name"]).first()
            if not existing_cat:
                category = Category(**cat_data)
                db.add(category)
                print(f"Created category: {cat_data['name']}")

        # Create sample products
        db.flush()  # Ensure categories are saved and have IDs

        electronics_cat = db.query(Category).filter(Category.name == "Electronics").first()
        groceries_cat = db.query(Category).filter(Category.name == "Groceries").first()

        sample_products = [
            {
                "name": "Sample Smartphone",
                "description": "A sample smartphone for testing",
                "sku": "PHONE001",
                "barcode": "1234567890123",
                "price": Decimal("299.99"),
                "cost_price": Decimal("200.00"),
                "quantity_in_stock": 50,
                "minimum_stock_level": 10,
                "category_id": electronics_cat.id if electronics_cat else None
            },
            {
                "name": "Sample Laptop",
                "description": "A sample laptop for testing",
                "sku": "LAPTOP001",
                "barcode": "2345678901234",
                "price": Decimal("899.99"),
                "cost_price": Decimal("650.00"),
                "quantity_in_stock": 20,
                "minimum_stock_level": 5,
                "category_id": electronics_cat.id if electronics_cat else None
            },
            {
                "name": "Sample Bread",
                "description": "Fresh bread",
                "sku": "BREAD001",
                "barcode": "3456789012345",
                "price": Decimal("2.99"),
                "cost_price": Decimal("1.50"),
                "quantity_in_stock": 100,
                "minimum_stock_level": 20,
                "category_id": groceries_cat.id if groceries_cat else None
            }
        ]

        for product_data in sample_products:
            existing_product = db.query(Product).filter(Product.sku == product_data["sku"]).first()
            if not existing_product:
                product = Product(**product_data)
                db.add(product)
                print(f"Created product: {product_data['name']}")

        # Create default system settings
        default_settings = [
            {"key": "store_name", "value": "SwiftScan POS Store", "description": "Store name"},
            {"key": "store_address", "value": "123 Main St, City, State 12345", "description": "Store address"},
            {"key": "store_phone", "value": "(555) 123-4567", "description": "Store phone number"},
            {"key": "tax_rate", "value": "0.08", "description": "Default tax rate (8%)"},
            {"key": "currency", "value": "USD", "description": "Currency symbol"}
        ]

        for setting_data in default_settings:
            existing_setting = db.query(SystemSettings).filter(SystemSettings.key == setting_data["key"]).first()
            if not existing_setting:
                setting = SystemSettings(**setting_data)
                db.add(setting)
                print(f"Created setting: {setting_data['key']}")

        db.commit()
        print("\n[SUCCESS] Database initialization completed successfully!")
        print("\n[INFO] TEST LOGIN CREDENTIALS:")
        print("=" * 50)
        print("[ADMIN] ADMIN LOGIN:")
        print(f"   Email: {settings.ADMIN_EMAIL}")
        print(f"   Password: {settings.ADMIN_PASSWORD}")
        print("\n[CASHIER] CASHIER LOGINS:")
        for cashier in cashier_data:
            print(f"   Name: {cashier['name']}")
            print(f"   Secret Phrase: {cashier['phrase']}")
        print("\n[INFO] You can now start the servers and test the system!")

    except Exception as e:
        print(f"[ERROR] Error initializing database: {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    init_database()