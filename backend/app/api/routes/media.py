import os
import uuid
import shutil
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.post import MediaFile

router = APIRouter(prefix="/media", tags=["Media"])

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/upload")
def upload_media(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    allowed_types = ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/quicktime"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Unsupported file type. Use JPG, PNG, WEBP, or MP4.")

    ext = os.path.splitext(file.filename)[1] or ".bin"
    filename = f"{uuid.uuid4().hex}{ext}"
    file_path = os.path.join(UPLOAD_DIR, filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    file_size = os.path.getsize(file_path)
    file_url = f"http://127.0.0.1:8000/uploads/{filename}"

    media_record = MediaFile(
        user_id=current_user.id,
        file_url=file_url,
        mime_type=file.content_type,
        file_size=file_size
    )
    db.add(media_record)
    db.commit()
    db.refresh(media_record)

    return {
        "id": media_record.id,
        "file_url": media_record.file_url,
        "mime_type": media_record.mime_type
    }
