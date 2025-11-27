# SwiftScan POS - API Reference

Complete API documentation for SwiftScan POS backend.

**Base URL:** `http://localhost:8000/api`

**API Documentation UI:** 
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

---

## Authentication

All protected endpoints require a Bearer token in the Authorization header:
```
Authorization: Bearer <access_token>
```

### Admin Login
```http
POST /api/auth/admin/login
```

**Request Body:**
```json
{
  "email": "admin@swiftscan.com",
  "password": "admin123"
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer",
  "user_type": "admin"
}
```

### Cashier Login
```http
POST /api/auth/cashier/login
```

**Request Body:**
```json
{
  "cashier_name": "john_cashier",
  "secret_phrase": "apple-tree-123"
}
```

**Response:**
```json
{
  "access_token": "session_token_here",
  "token_type": "bearer",
  "user_type": "cashier"
}
```

### Get Current User
```http
GET /api/auth/me
```

**Response (Admin):**
```json
{
  "type": "admin",
  "id": 1,
  "username": "admin",
  "email": "admin@swiftscan.com",
  "full_name": "System Administrator",
  "is_admin": true
}
```

### Logout
```http
POST /api/auth/logout
```

### Change Password (Admin only)
```http
POST /api/auth/change-password
```

**Request Body:**
```json
{
  "current_password": "old_password",
  "new_password": "new_secure_password"
}
```

---

## Products

### List Products
```http
GET /api/products/
```

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| skip | int | 0 | Number of records to skip |
| limit | int | 100 | Maximum records to return |
| search | string | null | Search by name, SKU, or barcode |
| category_id | int | null | Filter by category |
| active_only | bool | true | Only show active products |

**Response:**
```json
[
  {
    "id": 1,
    "name": "Sample Product",
    "description": "Product description",
    "sku": "PROD001",
    "barcode": "1234567890123",
    "price": "29.99",
    "cost_price": "15.00",
    "quantity_in_stock": 100,
    "minimum_stock_level": 10,
    "category_id": 1,
    "is_active": true,
    "created_at": "2024-01-01T00:00:00",
    "category": {
      "id": 1,
      "name": "Electronics"
    }
  }
]
```

### Create Product
```http
POST /api/products/
```

**Request Body:**
```json
{
  "name": "New Product",
  "description": "Product description",
  "sku": "NEWPROD001",
  "barcode": "1234567890124",
  "price": 49.99,
  "cost_price": 25.00,
  "quantity_in_stock": 50,
  "minimum_stock_level": 5,
  "category_id": 1,
  "is_active": true
}
```

### Get Single Product
```http
GET /api/products/{product_id}
```

### Update Product
```http
PUT /api/products/{product_id}
```

### Delete Product (Admin only)
```http
DELETE /api/products/{product_id}
```
*Note: This performs a soft delete (sets is_active to false)*

### Low Stock Alert
```http
GET /api/products/low-stock/alert
```

**Response:**
```json
{
  "count": 5,
  "products": [...]
}
```

---

## Categories

### List Categories
```http
GET /api/products/categories
```

### Create Category
```http
POST /api/products/categories
```

**Request Body:**
```json
{
  "name": "Electronics",
  "description": "Electronic items and gadgets"
}
```

---

## Transactions

### Create Transaction
```http
POST /api/transactions/
```

**Request Body:**
```json
{
  "total_amount": 59.97,
  "tax_amount": 4.80,
  "discount_amount": 0,
  "discount_type": null,
  "payment_method": "cash",
  "transaction_type": "sale",
  "receipt_type": "print",
  "customer_name": "John Doe",
  "customer_phone": "555-1234",
  "notes": "",
  "items": [
    {
      "product_id": 1,
      "quantity": 2,
      "unit_price": 29.99
    }
  ]
}
```

**Response:**
```json
{
  "id": 1,
  "transaction_number": "TXN-20240101120000-ABC12345",
  "user_id": null,
  "cashier_name": "john_cashier",
  "total_amount": "59.97",
  "tax_amount": "4.80",
  "payment_status": "completed",
  "created_at": "2024-01-01T12:00:00",
  "items": [...]
}
```

### List Transactions
```http
GET /api/transactions/
```

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| skip | int | Records to skip |
| limit | int | Max records to return |
| start_date | date | Filter by start date |
| end_date | date | Filter by end date |
| payment_method | string | Filter by payment method |

### Get Transaction by ID
```http
GET /api/transactions/{transaction_id}
```

### Get Transaction by Number
```http
GET /api/transactions/number/{transaction_number}
```

### Cancel Transaction (Admin only)
```http
PUT /api/transactions/{transaction_id}/cancel
```

### Daily Statistics (Admin only)
```http
GET /api/transactions/stats/daily
```

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| target_date | date | Date for stats (default: today) |

---

## Barcode

### Generate Barcode
```http
POST /api/barcode/generate
```

**Request Body:**
```json
{
  "data": "1234567890123",
  "barcode_type": "code128"
}
```

**Response:** PNG image

### Get Product by Barcode
```http
GET /api/barcode/lookup/{barcode}
```

---

## Staff Management (Admin only)

### List Cashiers
```http
GET /api/staff/cashiers
```

### Create Cashier
```http
POST /api/staff/cashiers
```

**Request Body:**
```json
{
  "cashier_name": "new_cashier",
  "secret_phrase": "custom-phrase-123"
}
```

### Update Cashier
```http
PUT /api/staff/cashiers/{cashier_id}
```

### Delete Cashier
```http
DELETE /api/staff/cashiers/{cashier_id}
```

---

## Admin Dashboard

### Get Dashboard Stats
```http
GET /api/admin/dashboard/stats
```

**Response:**
```json
{
  "total_sales_today": 1250.50,
  "total_transactions_today": 25,
  "total_products": 150,
  "low_stock_products": 5,
  "total_revenue_this_month": 35000.00
}
```

---

## Error Responses

All errors follow this format:
```json
{
  "detail": "Error message here"
}
```

**Common HTTP Status Codes:**
| Code | Description |
|------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 422 | Validation Error |
| 429 | Too Many Requests |
| 500 | Internal Server Error |

---

## Rate Limiting

- **60 requests per minute** per IP address
- After **5 failed login attempts**, account is locked for **30 minutes**
