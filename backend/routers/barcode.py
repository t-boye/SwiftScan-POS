import io
import base64
from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session
import barcode
from barcode.writer import ImageWriter
import qrcode
from PIL import Image

from database import get_db
from models import Product
from auth import get_current_cashier_or_admin

router = APIRouter()


@router.get("/generate/{product_id}")
def generate_barcode(
    product_id: int,
    barcode_type: str = "code128",
    db: Session = Depends(get_db),
    current_user_data = Depends(get_current_cashier_or_admin)
):
    # Get product
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    try:
        # Generate barcode
        if barcode_type.lower() == "qr":
            # Generate QR code
            qr = qrcode.QRCode(version=1, box_size=10, border=5)
            qr.add_data(f"PRODUCT:{product.sku}:{product.name}")
            qr.make(fit=True)

            img = qr.make_image(fill_color="black", back_color="white")

            # Convert to base64
            buffer = io.BytesIO()
            img.save(buffer, format='PNG')
            buffer.seek(0)
            img_str = base64.b64encode(buffer.getvalue()).decode()

            return {
                "product_id": product_id,
                "barcode_type": "qr",
                "barcode_data": product.sku,
                "image": f"data:image/png;base64,{img_str}"
            }

        else:
            # Generate linear barcode
            barcode_class = barcode.get_barcode_class(barcode_type)
            code = barcode_class(product.sku, writer=ImageWriter())

            # Generate barcode image
            buffer = io.BytesIO()
            code.write(buffer)
            buffer.seek(0)

            # Convert to base64
            img_str = base64.b64encode(buffer.getvalue()).decode()

            return {
                "product_id": product_id,
                "barcode_type": barcode_type,
                "barcode_data": product.sku,
                "image": f"data:image/png;base64,{img_str}"
            }

    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error generating barcode: {str(e)}")


@router.get("/scan/{barcode_data}")
def scan_barcode(
    barcode_data: str,
    db: Session = Depends(get_db),
    current_user_data = Depends(get_current_cashier_or_admin)
):
    # Look for product by barcode or SKU
    product = db.query(Product).filter(
        (Product.barcode == barcode_data) | (Product.sku == barcode_data)
    ).first()

    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    return {
        "product_id": product.id,
        "name": product.name,
        "sku": product.sku,
        "barcode": product.barcode,
        "price": float(product.price),
        "quantity_in_stock": product.quantity_in_stock,
        "is_active": product.is_active
    }


@router.post("/bulk-generate")
def bulk_generate_barcodes(
    product_ids: list[int],
    barcode_type: str = "code128",
    db: Session = Depends(get_db),
    current_user_data = Depends(get_current_cashier_or_admin)
):
    results = []

    for product_id in product_ids:
        try:
            product = db.query(Product).filter(Product.id == product_id).first()
            if not product:
                results.append({
                    "product_id": product_id,
                    "success": False,
                    "error": "Product not found"
                })
                continue

            if barcode_type.lower() == "qr":
                # Generate QR code
                qr = qrcode.QRCode(version=1, box_size=10, border=5)
                qr.add_data(f"PRODUCT:{product.sku}:{product.name}")
                qr.make(fit=True)

                img = qr.make_image(fill_color="black", back_color="white")

                # Convert to base64
                buffer = io.BytesIO()
                img.save(buffer, format='PNG')
                buffer.seek(0)
                img_str = base64.b64encode(buffer.getvalue()).decode()

                results.append({
                    "product_id": product_id,
                    "product_name": product.name,
                    "success": True,
                    "barcode_type": "qr",
                    "barcode_data": product.sku,
                    "image": f"data:image/png;base64,{img_str}"
                })

            else:
                # Generate linear barcode
                barcode_class = barcode.get_barcode_class(barcode_type)
                code = barcode_class(product.sku, writer=ImageWriter())

                # Generate barcode image
                buffer = io.BytesIO()
                code.write(buffer)
                buffer.seek(0)

                # Convert to base64
                img_str = base64.b64encode(buffer.getvalue()).decode()

                results.append({
                    "product_id": product_id,
                    "product_name": product.name,
                    "success": True,
                    "barcode_type": barcode_type,
                    "barcode_data": product.sku,
                    "image": f"data:image/png;base64,{img_str}"
                })

        except Exception as e:
            results.append({
                "product_id": product_id,
                "success": False,
                "error": f"Error generating barcode: {str(e)}"
            })

    return {"results": results}