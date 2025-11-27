from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import uvicorn

from database import engine, create_tables
from routers import auth, products, transactions, admin, barcode, staff
from config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables on startup
    create_tables()
    yield


app = FastAPI(
    title="SwiftScan POS API",
    description="A comprehensive POS and barcode system for retail",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware - environment-aware configuration
if settings.ENV == "development":
    # Development: Allow all origins for easier testing
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    print("CORS: Development mode - allowing all origins")
else:
    # Production: Restrict to specific origins
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=settings.CORS_ALLOW_CREDENTIALS,
        allow_methods=settings.cors_methods_list,
        allow_headers=settings.cors_headers_list,
    )
    print(f"CORS: Production mode - allowing origins: {settings.CORS_ORIGINS}")

# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(products.router, prefix="/api/products", tags=["Products"])
app.include_router(transactions.router, prefix="/api/transactions", tags=["Transactions"])
app.include_router(admin.router, prefix="/api/admin", tags=["Admin"])
app.include_router(barcode.router, prefix="/api/barcode", tags=["Barcode"])
app.include_router(staff.router, prefix="/api/staff", tags=["Staff Management"])

# Health & Root endpoints
@app.get("/")
async def root():
    return {
        "message": "SwiftScan POS API is running",
        "version": "1.0.0",
        "environment": settings.ENV
    }

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "environment": settings.ENV,
        "cors_enabled": True
    }

# Main entry point
if __name__ == "__main__":
    print(f"Starting SwiftScan POS API in {settings.ENV} mode")
    uvicorn.run(
        "main:app", 
        host="0.0.0.0", 
        port=8000, 
        reload=settings.ENV == "development"  # Only reload in development
    )