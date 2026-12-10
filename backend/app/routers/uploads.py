import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile

from app.dependencies import require_role

router = APIRouter(prefix="/uploads", tags=["Uploads"])

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)
MAX_SIZE = 2 * 1024 * 1024  # 2 MB


def detect_ext(data: bytes) -> str | None:
    # File name/type-ah nambaama, file-oda ulle irukkura bytes paathu check pannrom
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp"
    return None


@router.post("/poster")
async def upload_poster(
    request: Request,
    file: UploadFile = File(...),
    user=Depends(require_role("organizer")),
):
    data = await file.read(MAX_SIZE + 1)
    if len(data) > MAX_SIZE:
        raise HTTPException(status_code=413, detail="Image must be 2 MB or smaller")

    ext = detect_ext(data)
    if ext is None:
        raise HTTPException(status_code=400, detail="Only JPG, PNG or WEBP images are allowed")

    name = f"{uuid.uuid4().hex}{ext}"
    (UPLOAD_DIR / name).write_bytes(data)
    return {"url": f"{request.base_url}uploads/{name}"}