import os
import uuid
from pathlib import Path

import cloudinary
import cloudinary.uploader
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, require_role
from app.models.user import User
from app.schemas.UserResponse import UserResponse

load_dotenv()

router = APIRouter(prefix="/uploads", tags=["Uploads"])

# Pazhaya local images-ku StaticFiles mount (main.py) work aaga, folder irukkanum
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

MAX_SIZE = 2 * 1024 * 1024  # 2 MB

cloudinary.config(
    cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME"),
    api_key=os.getenv("CLOUDINARY_API_KEY"),
    api_secret=os.getenv("CLOUDINARY_API_SECRET"),
    secure=True,
)


def detect_ext(data: bytes) -> str | None:
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp"
    return None


def ensure_configured():
    if not (os.getenv("CLOUDINARY_CLOUD_NAME") and os.getenv("CLOUDINARY_API_KEY")
            and os.getenv("CLOUDINARY_API_SECRET")):
        raise HTTPException(status_code=503, detail="Image storage is not configured")


async def read_valid_image(file: UploadFile) -> bytes:
    data = await file.read(MAX_SIZE + 1)
    if len(data) > MAX_SIZE:
        raise HTTPException(status_code=413, detail="Image must be 2 MB or smaller")
    if detect_ext(data) is None:
        raise HTTPException(status_code=400, detail="Only JPG, PNG or WEBP images are allowed")
    return data


@router.post("/poster")
async def upload_poster(
    file: UploadFile = File(...),
    user=Depends(require_role("organizer")),
):
    ensure_configured()
    data = await read_valid_image(file)
    try:
        result = await run_in_threadpool(
            cloudinary.uploader.upload,
            data,
            folder="eventhouse/posters",
            public_id=uuid.uuid4().hex,
            resource_type="image",
            transformation={"width": 1200, "crop": "limit", "quality": "auto"},
        )
    except Exception:
        raise HTTPException(status_code=502, detail="Image upload failed, try again")
    return {"url": result["secure_url"]}


@router.post("/avatar", response_model=UserResponse)
async def upload_avatar(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ensure_configured()
    data = await read_valid_image(file)
    try:
        # Per-user fixed id + overwrite: pazhaya photo thaanaa replace aagum
        result = await run_in_threadpool(
            cloudinary.uploader.upload,
            data,
            folder="eventhouse/avatars",
            public_id=f"user_{current_user.id}",
            overwrite=True,
            invalidate=True,
            resource_type="image",
            transformation={"width": 256, "height": 256, "crop": "fill", "gravity": "auto"},
        )
    except Exception:
        raise HTTPException(status_code=502, detail="Image upload failed, try again")

    current_user.avatar_url = result["secure_url"]
    db.commit()
    db.refresh(current_user)
    return current_user


@router.delete("/avatar", response_model=UserResponse)
async def remove_avatar(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.avatar_url and "res.cloudinary.com" in current_user.avatar_url:
        ensure_configured()
        try:
            await run_in_threadpool(
                cloudinary.uploader.destroy,
                f"eventhouse/avatars/user_{current_user.id}",
                invalidate=True,
            )
        except Exception:
            pass  # Cloudinary fail aanaalum DB-la remove aaganum
    current_user.avatar_url = None
    db.commit()
    db.refresh(current_user)
    return current_user