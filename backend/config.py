from pydantic_settings import BaseSettings
from typing import List, Literal, Optional


class Settings(BaseSettings):
    ENV: Literal["development", "production", "staging"] = "development"

    # Database Configuration
    DATABASE_URL: str = "sqlite:///./swiftscan_pos.db"

    # Security & Authentication
    SECRET_KEY: str = "your-secret-key-here-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    CASHIER_SESSION_EXPIRE_MINUTES: int = 480
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # Security Policies
    PASSWORD_MIN_LENGTH: int = 8
    PASSWORD_REQUIRE_UPPERCASE: bool = True
    PASSWORD_REQUIRE_LOWERCASE: bool = True
    PASSWORD_REQUIRE_NUMBERS: bool = True
    PASSWORD_REQUIRE_SPECIAL: bool = True

    # Account Security
    MAX_LOGIN_ATTEMPTS: int = 5
    ACCOUNT_LOCKOUT_DURATION_MINUTES: int = 30
    SESSION_TIMEOUT_MINUTES: int = 60
    FORCE_PASSWORD_CHANGE_DAYS: int = 90

    # Audit & Logging
    ENABLE_AUDIT_LOGGING: bool = True
    LOG_FAILED_LOGINS: bool = True
    LOG_SENSITIVE_OPERATIONS: bool = True
    RETAIN_LOGS_DAYS: int = 90

    # Admin Account Configuration
    ADMIN_EMAIL: str = "admin@swiftscan.com"
    ADMIN_PASSWORD: str = "admin123"
    ADMIN_USERNAME: str = "Administrator"

    # Cashier Configuration
    CASHIER_SECRET_PHRASE: str = "swiftscan2024"
    CASHIER_DEFAULT_PERMISSIONS: str = "sales,inventory_view,reports_view"

    # CORS Configuration
    CORS_ORIGINS: str = "http://localhost:5175,http://localhost:3000,http://127.0.0.1:5175"
    CORS_ALLOW_CREDENTIALS: bool = True
    CORS_ALLOW_METHODS: str = "GET,POST,PUT,DELETE,PATCH,OPTIONS"
    CORS_ALLOW_HEADERS: str = "*"

    # Business Configuration
    STORE_NAME: str = "Your Store Name"
    STORE_ADDRESS: str = "123 Store Address"
    STORE_CITY: str = "Your City"
    STORE_STATE: str = "Your State"
    STORE_ZIP: str = "12345"
    STORE_PHONE: str = "(555) 123-4567"
    STORE_EMAIL: str = "info@yourstore.com"
    STORE_WEBSITE: str = "www.yourstore.com"

    # Tax and Currency Configuration
    DEFAULT_TAX_RATE: float = 8.5
    TAX_INCLUDED_IN_PRICES: bool = False
    CURRENCY_SYMBOL: str = "$"
    CURRENCY_CODE: str = "USD"

    # Receipt Configuration
    RECEIPT_HEADER: str = "Thank you for shopping with us!"
    RECEIPT_FOOTER: str = "Please keep this receipt for your records"
    RETURN_POLICY: str = "Return Policy: 30 days with receipt"
    RECEIPT_WIDTH: int = 300
    RECEIPT_FONT_SIZE: int = 12

    # Inventory Management
    LOW_STOCK_THRESHOLD: int = 10
    ENABLE_REORDER_ALERTS: bool = True
    DEFAULT_CATEGORY: str = "General"

    # Barcode Configuration
    DEFAULT_BARCODE_TYPE: str = "code128"
    QR_CODE_SIZE: int = 10
    QR_CODE_BORDER: int = 5

    # File Upload Configuration
    MAX_UPLOAD_SIZE_MB: int = 10
    ALLOWED_IMAGE_EXTENSIONS: str = "jpg,jpeg,png,gif,webp"
    UPLOAD_DIRECTORY: str = "./uploads"

    # Performance Settings
    DB_POOL_SIZE: int = 5
    DB_MAX_OVERFLOW: int = 10
    RATE_LIMIT_PER_MINUTE: int = 60
    ENABLE_CACHING: bool = True
    CACHE_TTL_SECONDS: int = 300

    # Feature Flags
    ENABLE_BARCODE_SCANNING: bool = True
    ENABLE_RECEIPT_PRINTING: bool = True
    ENABLE_INVENTORY_TRACKING: bool = True
    ENABLE_CUSTOMER_MANAGEMENT: bool = True
    ENABLE_REPORTS: bool = True
    ENABLE_MULTI_CASHIER: bool = True

    # Development Settings
    DEBUG: bool = True
    RELOAD: bool = True
    ENABLE_DOCS: bool = True
    DOCS_URL: str = "/docs"
    REDOC_URL: str = "/redoc"

    # Health Check Configuration
    HEALTH_CHECK_PATH: str = "/health"
    DB_HEALTH_CHECK_TIMEOUT: int = 5

    # Logging Configuration
    LOG_LEVEL: str = "INFO"
    LOG_FILE: str = "./logs/swiftscan.log"
    LOG_REQUESTS: bool = True

    # Mobile App Configuration
    MOBILE_APP_ENABLED: bool = False
    MOBILE_API_VERSION: str = "v1"
    
    # Development vs Production CORS
    @property
    def cors_allow_all_origins(self) -> bool:
        """Allow all origins only in development mode"""
        return self.ENV == "development"

    @property
    def cors_origins_list(self) -> List[str]:
        """Convert CORS_ORIGINS string to list"""
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",")]

    @property
    def cors_methods_list(self) -> List[str]:
        """Convert CORS_ALLOW_METHODS string to list"""
        return [method.strip() for method in self.CORS_ALLOW_METHODS.split(",")]

    @property
    def cors_headers_list(self) -> List[str]:
        """Convert CORS_ALLOW_HEADERS string to list"""
        if self.CORS_ALLOW_HEADERS == "*":
            return ["*"]
        return [header.strip() for header in self.CORS_ALLOW_HEADERS.split(",")]

    @property
    def effective_cors_origins(self) -> List[str]:
        """Return appropriate CORS origins based on environment"""
        if self.ENV == "development":
            return ["*"]  # Allow all in development
        return self.cors_origins_list  # Use specific origins in production

    class Config:
        env_file = ".env"


settings = Settings()