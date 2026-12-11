from io import BytesIO

import qrcode
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfgen import canvas

NAVY = HexColor("#1e1b4b")
INDIGO = HexColor("#4f46e5")
GOLD = HexColor("#c9a227")
BG = HexColor("#f8f7ff")
GREY = HexColor("#6b7280")


def _fit(text: str, font: str, size: int, max_w: float) -> int:
    while size > 12 and stringWidth(text, font, size) > max_w:
        size -= 1
    return size


def build_certificate_pdf(
    student_name: str,
    event_title: str,
    event_date: str,
    organizer_name: str,
    certificate_code: str,
    verify_url: str,
) -> BytesIO:
    buffer = BytesIO()
    W, H = landscape(A4)
    c = canvas.Canvas(buffer, pagesize=(W, H))
    cx = W / 2

    # Background + borders
    c.setFillColor(BG)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    c.setStrokeColor(NAVY)
    c.setLineWidth(6)
    c.rect(8 * mm, 8 * mm, W - 16 * mm, H - 16 * mm, fill=0, stroke=1)
    c.setStrokeColor(GOLD)
    c.setLineWidth(1.5)
    c.rect(13 * mm, 13 * mm, W - 26 * mm, H - 26 * mm, fill=0, stroke=1)

    # Header band
    c.setFillColor(NAVY)
    c.rect(8 * mm, H - 48 * mm, W - 16 * mm, 40 * mm, fill=1, stroke=0)
    c.setFillColor(GOLD)
    c.rect(8 * mm, H - 50 * mm, W - 16 * mm, 2 * mm, fill=1, stroke=0)

    c.setFillColor(white)
    c.setFont("Helvetica-Bold", 38)
    c.drawCentredString(cx, H - 29 * mm, "CERTIFICATE")
    c.setFillColor(GOLD)
    c.setFont("Helvetica", 15)
    c.drawCentredString(cx, H - 40 * mm, "OF  PARTICIPATION")

    # Body
    c.setFillColor(GREY)
    c.setFont("Helvetica", 14)
    c.drawCentredString(cx, H - 68 * mm, "This certificate is proudly presented to")

    name_size = _fit(student_name, "Times-BoldItalic", 42, W - 70 * mm)
    c.setFillColor(NAVY)
    c.setFont("Times-BoldItalic", name_size)
    c.drawCentredString(cx, H - 88 * mm, student_name)

    c.setStrokeColor(GOLD)
    c.setLineWidth(1.2)
    c.line(cx - 85 * mm, H - 94 * mm, cx + 85 * mm, H - 94 * mm)

    c.setFillColor(GREY)
    c.setFont("Helvetica", 14)
    c.drawCentredString(cx, H - 107 * mm, "for successfully attending")

    title_size = _fit(event_title, "Helvetica-Bold", 26, W - 70 * mm)
    c.setFillColor(INDIGO)
    c.setFont("Helvetica-Bold", title_size)
    c.drawCentredString(cx, H - 122 * mm, event_title)

    c.setFillColor(GREY)
    c.setFont("Helvetica", 13)
    c.drawCentredString(cx, H - 134 * mm, f"held on {event_date}")

    # Footer left: QR + ID
    qr_img = qrcode.make(verify_url)
    qr_buf = BytesIO()
    qr_img.save(qr_buf, format="PNG")
    qr_buf.seek(0)
    c.drawImage(ImageReader(qr_buf), 22 * mm, 20 * mm, 28 * mm, 28 * mm)

    c.setFillColor(NAVY)
    c.setFont("Helvetica-Bold", 8)
    c.drawString(54 * mm, 40 * mm, "CERTIFICATE ID")
    c.setFont("Helvetica", 9)
    c.drawString(54 * mm, 34 * mm, certificate_code)
    c.setFillColor(GREY)
    c.setFont("Helvetica", 8)
    c.drawString(54 * mm, 27 * mm, "Scan the QR code to verify")

    # Footer center: seal
    c.setFillColor(GOLD)
    c.circle(cx, 32 * mm, 13 * mm, fill=1, stroke=0)
    c.setStrokeColor(white)
    c.setLineWidth(1)
    c.circle(cx, 32 * mm, 10.5 * mm, fill=0, stroke=1)
    c.setFillColor(white)
    c.setFont("Helvetica-Bold", 8)
    c.drawCentredString(cx, 33.5 * mm, "EVENT")
    c.drawCentredString(cx, 29 * mm, "HOUSE")

    # Footer right: organizer signature line
        # Footer right: organizer name (no signature line)
    c.setFillColor(GREY)
    c.setFont("Helvetica", 9)
    c.drawRightString(W - 25 * mm, 38 * mm, "ORGANIZED BY")
    c.setFillColor(NAVY)
    c.setFont("Helvetica-Bold", 12)
    c.drawRightString(W - 25 * mm, 31 * mm, organizer_name)

    c.showPage()
    c.save()
    buffer.seek(0)
    return buffer