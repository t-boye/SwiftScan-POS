# SwiftScan POS - Database Schema

Complete database schema documentation for SwiftScan POS.

---

## Table Definitions

### Users
Stores admin users (authentication with email/password).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | INTEGER | PK, AUTO | Primary key |
| email | VARCHAR | UNIQUE, NULL | Admin email |
| username | VARCHAR | UNIQUE, NOT NULL | Username |
| hashed_password | VARCHAR | NULL | Bcrypt hashed password |
| full_name | VARCHAR | NULL | Display name |
| is_active | BOOLEAN | DEFAULT TRUE | Account status |
| is_admin | BOOLEAN | DEFAULT FALSE | Admin flag |
| is_cashier | BOOLEAN | DEFAULT TRUE | Cashier flag |
| created_at | DATETIME | DEFAULT NOW | Creation timestamp |
| updated_at | DATETIME | ON UPDATE | Last update timestamp |

---

### CashierSessions
Stores active cashier sessions.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | INTEGER | PK, AUTO | Primary key |
| cashier_name | VARCHAR | NOT NULL | Cashier identifier |
| secret_phrase | VARCHAR | NOT NULL | Authentication phrase |
| session_token | VARCHAR | UNIQUE | Session token |
| is_active | BOOLEAN | DEFAULT TRUE | Session status |
| created_at | DATETIME | DEFAULT NOW | Session start |
| expires_at | DATETIME | NOT NULL | Session expiration |

---

### Categories
Product categories for organization.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | INTEGER | PK, AUTO | Primary key |
| name | VARCHAR | UNIQUE, NOT NULL | Category name |
| description | TEXT | NULL | Category description |
| created_at | DATETIME | DEFAULT NOW | Creation timestamp |

---

### Products
Store inventory items.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | INTEGER | PK, AUTO | Primary key |
| name | VARCHAR | INDEX, NOT NULL | Product name |
| description | TEXT | NULL | Product description |
| sku | VARCHAR | UNIQUE, INDEX | Stock Keeping Unit |
| barcode | VARCHAR | UNIQUE, INDEX | Barcode number |
| price | DECIMAL(10,2) | NOT NULL | Selling price |
| cost_price | DECIMAL(10,2) | NULL | Cost price |
| quantity_in_stock | INTEGER | DEFAULT 0 | Current stock |
| minimum_stock_level | INTEGER | DEFAULT 0 | Low stock threshold |
| category_id | INTEGER | FK -> categories | Category reference |
| is_active | BOOLEAN | DEFAULT TRUE | Product status |
| created_at | DATETIME | DEFAULT NOW | Creation timestamp |
| updated_at | DATETIME | ON UPDATE | Last update |

---

### Transactions
Sales transaction records.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | INTEGER | PK, AUTO | Primary key |
| transaction_number | VARCHAR | UNIQUE | TXN-YYYYMMDDHHMMSS-XXXXXXXX |
| user_id | INTEGER | FK -> users, NULL | Admin user (if admin sale) |
| cashier_name | VARCHAR | NULL | Cashier name (if cashier sale) |
| total_amount | DECIMAL(10,2) | NOT NULL | Total sale amount |
| tax_amount | DECIMAL(10,2) | DEFAULT 0 | Tax amount |
| discount_amount | DECIMAL(10,2) | DEFAULT 0 | Discount applied |
| discount_type | VARCHAR | NULL | percentage/fixed/senior/etc |
| payment_method | VARCHAR | NOT NULL | cash/card/mobile/mixed |
| payment_status | VARCHAR | DEFAULT completed | completed/pending/cancelled |
| transaction_type | VARCHAR | NULL | sale/return/exchange/refund |
| receipt_type | VARCHAR | NULL | print/digital/both |
| customer_name | VARCHAR | NULL | Customer name |
| customer_phone | VARCHAR | NULL | Customer phone |
| notes | TEXT | NULL | Transaction notes |
| created_at | DATETIME | DEFAULT NOW | Transaction timestamp |

---

### TransactionItems
Line items for each transaction.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | INTEGER | PK, AUTO | Primary key |
| transaction_id | INTEGER | FK -> transactions | Parent transaction |
| product_id | INTEGER | FK -> products | Product sold |
| quantity | INTEGER | NOT NULL | Quantity sold |
| unit_price | DECIMAL(10,2) | NOT NULL | Price per unit |
| total_price | DECIMAL(10,2) | NOT NULL | quantity x unit_price |

---

### InventoryMovements
Track all inventory changes for audit.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | INTEGER | PK, AUTO | Primary key |
| product_id | INTEGER | FK -> products | Product reference |
| movement_type | VARCHAR | NOT NULL | in/out/adjustment |
| quantity | INTEGER | NOT NULL | Quantity moved |
| reference_type | VARCHAR | NULL | sale/purchase/adjustment |
| reference_id | INTEGER | NULL | Transaction ID or other ref |
| notes | TEXT | NULL | Movement notes |
| created_at | DATETIME | DEFAULT NOW | Movement timestamp |

---

### SystemSettings
Key-value store for application settings.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | INTEGER | PK, AUTO | Primary key |
| key | VARCHAR | UNIQUE | Setting key |
| value | TEXT | NULL | Setting value |
| description | TEXT | NULL | Setting description |
| created_at | DATETIME | DEFAULT NOW | Creation timestamp |
| updated_at | DATETIME | ON UPDATE | Last update |

---

## Relationships

### One-to-Many
- User -> Transaction (user_id)
- Category -> Product (category_id)
- Transaction -> TransactionItem (transaction_id)
- Product -> TransactionItem (product_id)
- Product -> InventoryMovement (product_id)

---

## Sample Queries

### Get Daily Sales Total


### Get Low Stock Products

