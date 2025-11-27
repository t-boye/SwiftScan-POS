# SwiftScan POS

A comprehensive Point of Sale (POS) system with barcode scanning functionality for retail businesses. Built with Python FastAPI backend and React frontend.

## Features

### For Clients (POS Users)
- **Intuitive POS Interface**: Easy-to-use point of sale system
- **Barcode Scanning**: Scan product barcodes to add items to cart
- **Product Search**: Search products by name, SKU, or barcode
- **Multiple Payment Methods**: Support for cash, card, and mobile payments
- **Real-time Inventory**: View current stock levels
- **Transaction Management**: Process sales with tax and discount calculations

### For Admins (Store Owners)
- **Dashboard Analytics**: Comprehensive overview of sales and inventory
- **Product Management**: Add, edit, and delete products with categories
- **Barcode Generation**: Generate and print barcodes for products
- **Inventory Tracking**: Monitor stock levels and low-stock alerts
- **Transaction History**: View detailed sales reports and transaction logs
- **User Management**: Manage staff accounts and permissions
- **Sales Reports**: Export transaction data and generate reports

### Technical Features
- **RESTful API**: FastAPI backend with automatic API documentation
- **Real-time Updates**: Live inventory updates across all clients
- **Secure Authentication**: JWT-based authentication with role-based access
- **Database Management**: SQLAlchemy ORM with support for PostgreSQL/SQLite
- **Responsive Design**: Works on desktop, tablet, and mobile devices
- **Barcode Support**: Multiple barcode formats (Code128, QR codes, etc.)

## Technology Stack

### Backend
- **FastAPI**: Modern, fast web framework for building APIs
- **SQLAlchemy**: SQL toolkit and ORM
- **PostgreSQL/SQLite**: Database management
- **JWT Authentication**: Secure token-based authentication
- **Python-barcode**: Barcode generation library
- **Pillow**: Image processing for barcode generation

### Frontend
- **React 19**: Modern React with hooks
- **React Router**: Client-side routing
- **React Query**: Data fetching and caching
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Beautiful icon library
- **React Hook Form**: Form management
- **Axios**: HTTP client for API calls

## Installation

### Prerequisites
- Python 3.8 or higher
- Node.js 16 or higher
- PostgreSQL (optional, SQLite is used by default)

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create a virtual environment:
```bash
python -m venv venv
```

3. Activate the virtual environment:
```bash
# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate
```

4. Install dependencies:
```bash
pip install -r requirements.txt
```

5. Create environment file:
```bash
cp .env.example .env
```

6. Edit `.env` file with your settings (optional for development)

7. Initialize the database:
```bash
python init_db.py
```

8. Start the backend server:
```bash
python main.py
```

The backend will be available at `http://localhost:8000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

## Default Credentials

After running the database initialization, you can log in with:

- **Admin Account**:
  - Username: `admin`
  - Password: `admin123`

## API Documentation

Once the backend is running, you can access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Project Structure

```
SwiftScan-POS/
├── backend/
│   ├── routers/           # API route handlers
│   ├── models.py          # Database models
│   ├── schemas.py         # Pydantic schemas
│   ├── auth.py           # Authentication logic
│   ├── database.py       # Database configuration
│   ├── config.py         # Application settings
│   ├── main.py           # FastAPI application
│   ├── init_db.py        # Database initialization
│   └── requirements.txt  # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── contexts/     # React contexts
│   │   ├── services/     # API services
│   │   └── utils/        # Utility functions
│   ├── public/           # Static assets
│   └── package.json      # Node dependencies
└── README.md
```

## Usage

### For Store Owners (Admins)

1. **Initial Setup**:
   - Log in with admin credentials
   - Add product categories
   - Add products with SKUs and pricing
   - Generate barcodes for products

2. **Daily Operations**:
   - Monitor dashboard for sales overview
   - Check low stock alerts
   - Review transaction history
   - Generate sales reports

### For Store Staff (Clients)

1. **Processing Sales**:
   - Scan product barcodes or search manually
   - Add items to cart
   - Apply discounts or taxes
   - Select payment method
   - Complete transaction

2. **Inventory Checks**:
   - Search products to check stock levels
   - View product information

## Deployment

### Backend Deployment

1. Set environment variables for production
2. Use a production WSGI server like Gunicorn:
```bash
pip install gunicorn
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker
```

### Frontend Deployment

1. Build the production version:
```bash
npm run build
```

2. Serve the built files using a web server like Nginx

### Database Migration

For production, consider using Alembic for database migrations:
```bash
pip install alembic
alembic init alembic
alembic revision --autogenerate -m "Initial migration"
alembic upgrade head
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License. See the LICENSE file for details.

## Support

For support or questions, please contact the development team or create an issue in the repository.

## Changelog

### Version 1.0.0
- Initial release
- Complete POS functionality
- Admin dashboard
- Barcode generation and scanning
- User authentication and authorization
- Product and inventory management
- Transaction processing and history