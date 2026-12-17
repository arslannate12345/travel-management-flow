"""QR code generation for vehicles.

Each vehicle gets a unique QR code generated when it is saved. The QR encodes
the scan URL (frontend route) that populates the vehicle's data when scanned.
"""
import io
import os
from django.conf import settings
from django.core.files.base import ContentFile


def _frontend_origin():
    """Frontend origin used inside the QR payload. Falls back to a relative path."""
    return getattr(settings, 'FRONTEND_ORIGIN', '').rstrip('/')


def vehicle_scan_url(qr_uid):
    """Public URL that a QR scan should open."""
    origin = _frontend_origin()
    path = f'/vehicle-scan/{qr_uid}/'
    return f'{origin}{path}' if origin else path


def generate_vehicle_qr(qr_uid):
    """Generate a QR PNG for the vehicle and return it as a Django ContentFile."""
    import qrcode
    from PIL import Image, ImageDraw, ImageFont  # noqa: F401

    payload = vehicle_scan_url(qr_uid)
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=10,
        border=4,
    )
    qr.add_data(payload)
    qr.make(fit=True)
    img = qr.make_image(fill_color='black', back_color='white').convert('RGB')

    # NESPAK-branded label under the QR
    width, qr_height = img.size
    label_h = 46
    canvas = Image.new('RGB', (width, qr_height + label_h), 'white')
    canvas.paste(img, (0, 0))
    draw = ImageDraw.Draw(canvas)
    label = 'NESPAK Vehicle QR'
    try:
        font = ImageFont.truetype('arial.ttf', 22)
    except OSError:
        font = ImageFont.load_default()
    tw = draw.textbbox((0, 0), label, font=font)[2]
    draw.text(((width - tw) // 2, qr_height + 12), label, fill='#0b3d2e', font=font)

    buffer = io.BytesIO()
    canvas.save(buffer, format='PNG')
    return ContentFile(buffer.getvalue(), name=f'vehicle_{qr_uid}.png')
