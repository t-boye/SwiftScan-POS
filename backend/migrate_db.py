#!/usr/bin/env python3
"""
Database migration script to add new columns to transactions table
"""

import sqlite3
import os
from pathlib import Path

def migrate_database():
    """Add new columns to transactions table"""

    # Get the database path
    db_path = Path(__file__).parent / "swiftscan_pos.db"

    if not db_path.exists():
        print("Database file not found. Please run init_db.py first.")
        return

    try:
        # Connect to database
        conn = sqlite3.connect(str(db_path))
        cursor = conn.cursor()

        # Check if columns already exist
        cursor.execute("PRAGMA table_info(transactions)")
        columns = [column[1] for column in cursor.fetchall()]

        migrations = []

        # Add discount_type column if it doesn't exist
        if 'discount_type' not in columns:
            migrations.append("ALTER TABLE transactions ADD COLUMN discount_type VARCHAR")

        # Add transaction_type column if it doesn't exist
        if 'transaction_type' not in columns:
            migrations.append("ALTER TABLE transactions ADD COLUMN transaction_type VARCHAR")

        # Add receipt_type column if it doesn't exist
        if 'receipt_type' not in columns:
            migrations.append("ALTER TABLE transactions ADD COLUMN receipt_type VARCHAR")

        # Execute migrations
        if migrations:
            print(f"Applying {len(migrations)} migrations...")
            for migration in migrations:
                print(f"  - {migration}")
                cursor.execute(migration)

            conn.commit()
            print("✅ Database migration completed successfully!")
        else:
            print("✅ Database is already up to date!")

    except Exception as e:
        print(f"❌ Migration failed: {e}")
        conn.rollback()
    finally:
        conn.close()

if __name__ == "__main__":
    migrate_database()