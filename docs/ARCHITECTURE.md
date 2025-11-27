# SwiftScan POS - Architecture Overview

Technical architecture documentation for SwiftScan POS.

---

## System Architecture

```
+---------------------------------------------+
|              Client Layer                   |
|  +---------------------------------------+  |
|  |     React Frontend (Vite)             |  |
|  |  - Components (Dashboard, POS)        |  |
|  |  - React Context (Auth State)         |  |
|  |  - Axios (HTTP Client)                |  |
|  |  - Tailwind CSS (Styling)             |  |
|  +---------------------------------------+  |
+----------------------+----------------------+
                       | HTTP/REST
                       v
+---------------------------------------------+
|              API Layer                      |
|  +---------------------------------------+  |
|  |     FastAPI Application               |  |
|  |  - Routers (auth, products...)        |  |
|  |  - Pydantic Schemas                   |  |
|  |  - JWT Authentication                 |  |
|  |  - CORS Middleware                    |  |
|  +---------------------------------------+  |
+----------------------+----------------------+
                       | SQLAlchemy ORM
                       v
+---------------------------------------------+
|              Data Layer                     |
|  +---------------------------------------+  |
|  |  SQLite (Dev) / PostgreSQL (Prod)     |  |
|  |  - Users, Products, Transactions      |  |
|  |  - Inventory, Settings                |  |
|  +---------------------------------------+  |
+---------------------------------------------+
```

---

## Technology Stack

### Backend
| Technology | Purpose |
|------------|---------|
| FastAPI | Web framework |
| SQLAlchemy | ORM |
| Pydantic | Data validation |
| JWT (PyJWT) | Authentication |
| Uvicorn | ASGI server |
| python-barcode | Barcode generation |

### Frontend
| Technology | Purpose |
|------------|---------|
| React 18 | UI framework |
| Vite | Build tool |
| React Router | Routing |
| React Query | Data fetching |
| Tailwind CSS | Styling |
| Axios | HTTP client |
| Lucide React | Icons |

---

## Authentication Flow

### Admin Authentication
```
1. Admin submits email + password
2. Backend validates against hashed password
3. JWT token generated with user_type=admin
4. Token stored in localStorage
5. Token sent in Authorization header
```

### Cashier Authentication
```
1. Cashier submits name + secret phrase
2. Backend validates against CashierSession
3. Session token returned
4. Token stored in localStorage
5. Token sent in Authorization header
```

---

## API Structure

```
/api
|-- /auth
|   |-- POST /admin/login      # Admin login
|   |-- POST /cashier/login    # Cashier login
|   |-- GET  /me               # Current user info
|   |-- POST /logout           # Logout
|   +-- POST /change-password  # Change password
|
|-- /products
|   |-- GET    /               # List products
|   |-- POST   /               # Create product
|   |-- GET    /{id}           # Get product
|   |-- PUT    /{id}           # Update product
|   |-- DELETE /{id}           # Delete product
|   |-- GET    /categories     # List categories
|   +-- GET    /low-stock/alert # Low stock
|
|-- /transactions
|   |-- GET    /               # List transactions
|   |-- POST   /               # Create transaction
|   |-- GET    /{id}           # Get transaction
|   |-- PUT    /{id}/cancel    # Cancel transaction
|   +-- GET    /stats/daily    # Daily stats
|
|-- /barcode
|   |-- POST /generate         # Generate barcode
|   +-- GET  /lookup/{code}    # Lookup by barcode
|
|-- /staff
|   |-- GET    /cashiers       # List cashiers
|   |-- POST   /cashiers       # Create cashier
|   |-- PUT    /cashiers/{id}  # Update cashier
|   +-- DELETE /cashiers/{id}  # Delete cashier
|
+-- /admin
    +-- GET /dashboard/stats   # Dashboard stats
```

---

## Frontend Components

```
src/
|-- components/
|   |-- Login.jsx          # Login page (admin/cashier)
|   |-- Dashboard.jsx      # Admin dashboard
|   |-- POS.jsx            # Point of sale interface
|   |-- Products.jsx       # Product management
|   |-- Transactions.jsx   # Transaction history
|   |-- Staff.jsx          # Staff management
|   |-- Reports.jsx        # Reports & analytics
|   +-- Settings.jsx       # System settings
|
|-- contexts/
|   +-- AuthContext.jsx    # Authentication state
|
|-- services/
|   +-- api.js             # API client (Axios)
|
+-- utils/
    +-- helpers.js         # Utility functions
```

---

## Security Features

1. **JWT Authentication** - Stateless token-based auth
2. **Password Hashing** - Bcrypt with salt
3. **Rate Limiting** - 60 requests/minute
4. **Account Lockout** - 5 failed attempts = 30 min lock
5. **CORS** - Configurable origins
6. **Input Validation** - Pydantic schemas
7. **SQL Injection Protection** - SQLAlchemy ORM

---

## Data Flow Example: Create Sale

```
1. Cashier scans products in POS.jsx
2. Cart state updated locally
3. Cashier clicks "Complete Sale"
4. POST /api/transactions/ with items
5. Backend validates stock availability
6. Transaction created in database
7. Inventory updated (stock reduced)
8. InventoryMovement record created
9. Response returned with transaction details
10. Receipt displayed/printed
```

---

## Scalability Considerations

- **Database**: Use PostgreSQL for production
- **Caching**: Add Redis for session/query caching
- **Workers**: Scale Gunicorn workers (CPU cores x 2 + 1)
- **Load Balancing**: Nginx upstream for multiple backends
- **CDN**: Serve frontend from CDN
