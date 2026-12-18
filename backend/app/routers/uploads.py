import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile

from app.dependencies import require_role
from sqlalchemy.orm import Session

from app.database import get_db            # un path-ku match pannunga
from app.dependencies import get_current_user, require_role
from app.models.user import User
from app.schemas.UserResponse import UserResponse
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

@router.post("/avatar", response_model=UserResponse)
async def upload_avatar(
    request: Request,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    data = await file.read(MAX_SIZE + 1)
    if len(data) > MAX_SIZE:
        raise HTTPException(status_code=413, detail="Image must be 2 MB or smaller")

    ext = detect_ext(data)
    if ext is None:
        raise HTTPException(status_code=400, detail="Only JPG, PNG or WEBP images are allowed")

    name = f"{uuid.uuid4().hex}{ext}"
    (UPLOAD_DIR / name).write_bytes(data)

    # Pazhaya avatar-ah delete pannu (disk-la kuppai serala)
    old = current_user.avatar_url
    if old and "/uploads/" in old:
        (UPLOAD_DIR / old.rsplit("/", 1)[-1]).unlink(missing_ok=True)

    current_user.avatar_url = f"{request.base_url}uploads/{name}"
    db.commit()
    db.refresh(current_user)
    return current_user

@router.delete("/avatar", response_model=UserResponse)
def remove_avatar(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    old = current_user.avatar_url
    if old and "/uploads/" in old:
        (UPLOAD_DIR / old.rsplit("/", 1)[-1]).unlink(missing_ok=True)
    current_user.avatar_url = None
    db.commit()
    db.refresh(current_user)
    return current_user