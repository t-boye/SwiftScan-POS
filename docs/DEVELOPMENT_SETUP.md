# SwiftScan POS - Development Setup Guide

A complete guide for developers to set up their local development environment.

---

## Prerequisites

### Required Software
- **Python 3.8+** - [Download](https://www.python.org/downloads/)
- **Node.js 16+** - [Download](https://nodejs.org/)
- **Git** - [Download](https://git-scm.com/)

### Recommended Tools
- **VS Code** - Recommended IDE
- **Postman** or **Insomnia** - API testing
- **DB Browser for SQLite** - Database inspection

---

## Quick Start

### 1. Clone the Repository
```bash
git clone <repository-url>
cd SwiftScan-POS
```

### 2. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Copy environment template
cp .env.example .env

# Initialize database with sample data
python init_db.py

# Start the backend server
python main.py
```

Backend runs at: `http://localhost:8000`

### 3. Frontend Setup

```bash
# Open new terminal, navigate to frontend
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend runs at: `http://localhost:5173`

---

## Environment Configuration

### Backend Environment Variables

Create `backend/.env` file:

```env
# Environment Mode
ENV=development

# Database
DATABASE_URL=sqlite:///./swiftscan_pos.db

# Security
SECRET_KEY=your-secret-key-here-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=480

# Admin Account
ADMIN_EMAIL=admin@swiftscan.com
ADMIN_PASSWORD=admin123
ADMIN_USERNAME=Administrator

# CORS (allowed frontend origins)
CORS_ORIGINS=http://localhost:3000,http://localhost:5173

# Business Settings
DEFAULT_TAX_RATE=8.5
CURRENCY_SYMBOL=$
CURRENCY_CODE=USD

# Feature Flags
DEBUG=true
ENABLE_DOCS=true
```

### Frontend Environment (Optional)

Create `frontend/.env` if you need to override API URL:

```env
VITE_API_URL=http://localhost:8000/api
```

---

## Default Login Credentials

After running `python init_db.py`:

### Administrator
- **Email:** `admin@swiftscan.com`
- **Password:** `admin123`

### Test Cashiers
| Name | Secret Phrase |
|------|---------------|
| john_cashier | apple-tree-123 |
| jane_cashier | blue-moon-456 |
| mike_cashier | green-star-789 |

---

## Project Structure

```
SwiftScan-POS/
├── backend/
│   ├── routers/              # API route handlers
│   │   ├── admin.py          # Admin dashboard routes
│   │   ├── auth.py           # Authentication routes
│   │   ├── barcode.py        # Barcode generation routes
│   │   ├── products.py       # Product CRUD routes
│   │   ├── staff.py          # Staff management routes
│   │   └── transactions.py   # Transaction routes
│   ├── auth.py               # Authentication logic & JWT
│   ├── config.py             # Application configuration
│   ├── database.py           # Database connection
│   ├── init_db.py            # Database initialization
│   ├── main.py               # FastAPI application entry
│   ├── models.py             # SQLAlchemy ORM models
│   ├── schemas.py            # Pydantic validation schemas
│   ├── security_middleware.py # Security features
│   └── requirements.txt      # Python dependencies
│
├── frontend/
│   ├── src/
│   │   ├── components/       # React components
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── POS.jsx
│   │   │   ├── Products.jsx
│   │   │   └── ...
│   │   ├── contexts/         # React Context providers
│   │   │   └── AuthContext.jsx
│   │   ├── services/         # API service layer
│   │   │   └── api.js
│   │   └── utils/            # Utility functions
│   ├── App.jsx               # Main React component
│   ├── main.jsx              # React entry point
│   └── package.json          # Node dependencies
│
├── docs/                     # Documentation
├── docker-compose.yml        # Docker configuration
└── README.md
```

---

## Development Workflow

### Running Both Servers

**Option 1: Manual (Recommended for development)**
```bash
# Terminal 1 - Backend
cd backend
venv\Scripts\activate  # Windows
python main.py

# Terminal 2 - Frontend
cd frontend
npm run dev
```

**Option 2: Using start script**
```bash
# Windows
start.bat

# macOS/Linux
./start.sh
```

### API Documentation

With backend running, access:
- **Swagger UI:** http://localhost:8000/docs
- **ReDoc:** http://localhost:8000/redoc

### Database Management

```bash
# Reset database
cd backend
del swiftscan_pos.db  # Windows
rm swiftscan_pos.db   # macOS/Linux
python init_db.py
```

### Code Linting

```bash
# Frontend
cd frontend
npm run lint

# Backend (if configured)
pip install flake8
flake8 .
```

---

## Common Development Tasks

### Adding a New API Endpoint

1. **Create/modify router** in `backend/routers/`
2. **Add schemas** in `backend/schemas.py`
3. **Update models** if needed in `backend/models.py`
4. **Register router** in `backend/main.py`

### Adding a New Frontend Page

1. **Create component** in `frontend/src/components/`
2. **Add route** in `frontend/src/App.jsx`
3. **Create API service** if needed in `frontend/src/services/`

### Database Migrations

For production, use Alembic:
```bash
pip install alembic
alembic init alembic
alembic revision --autogenerate -m "Description"
alembic upgrade head
```

---

## Troubleshooting

### Backend Issues

**Port 8000 already in use:**
```bash
# Windows
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# macOS/Linux
lsof -i :8000
kill -9 <PID>
```

**Module not found errors:**
```bash
# Ensure virtual environment is activated
pip install -r requirements.txt
```

### Frontend Issues

**Node modules issues:**
```bash
rm -rf node_modules package-lock.json
npm install
```

**CORS errors:**
- Check `CORS_ORIGINS` in backend `.env`
- Ensure frontend URL is listed

### Database Issues

**Reset database:**
```bash
cd backend
rm swiftscan_pos.db
python init_db.py
```

---

## VS Code Recommended Extensions

- **Python** - ms-python.python
- **Pylance** - ms-python.vscode-pylance
- **ES7+ React Snippets** - dsznajder.es7-react-js-snippets
- **Tailwind CSS IntelliSense** - bradlc.vscode-tailwindcss
- **Prettier** - esbenp.prettier-vscode
- **GitLens** - eamodio.gitlens

### VS Code Settings (`.vscode/settings.json`)

```json
{
  "python.defaultInterpreterPath": "./backend/venv/Scripts/python",
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "[python]": {
    "editor.defaultFormatter": "ms-python.python"
  }
}
```

---

## Getting Help

- Check the [API Reference](./API_REFERENCE.md)
- Review [Architecture Overview](./ARCHITECTURE.md)
- Inspect API via Swagger UI at `/docs`
