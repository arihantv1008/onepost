from datetime import timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.db.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.post import Post, PostTarget, MediaFile
from app.schemas.post import PostCreate, PostResponse
from app.services.publisher import execute_publish

router = APIRouter(prefix="/posts", tags=["Posts"])

def attach_media_url(post: Post, db: Session):
    if post.media_id:
        media = db.query(MediaFile).filter(MediaFile.id == post.media_id).first()
        post.media_url = media.file_url if media else None
    else:
        post.media_url = None
    return post

@router.post("/", response_model=PostResponse, status_code=status.HTTP_201_CREATED)
def create_post(
    post_in: PostCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not post_in.targets:
        raise HTTPException(status_code=400, detail="At least one target platform is required.")

    scheduled_time = post_in.scheduled_at
    if scheduled_time and scheduled_time.tzinfo is None:
        scheduled_time = scheduled_time.replace(tzinfo=timezone.utc)

    initial_status = "scheduled" if scheduled_time else "draft"

    new_post = Post(
        user_id=current_user.id,
        media_id=post_in.media_id,
        title=post_in.title,
        scheduled_at=scheduled_time,
        status=initial_status
    )
    db.add(new_post)
    db.flush()

    for target_data in post_in.targets:
        target = PostTarget(
            post_id=new_post.id,
            platform=target_data.platform.lower(),
            caption=target_data.caption,
            status="scheduled" if scheduled_time else "pending"
        )
        db.add(target)

    db.commit()
    db.refresh(new_post)
    return attach_media_url(new_post, db)

@router.get("/", response_model=List[PostResponse])
def list_my_posts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user_posts = db.query(Post).filter(Post.user_id == current_user.id).all()
    return [attach_media_url(p, db) for p in user_posts]

@router.post("/{post_id}/publish", response_model=PostResponse)
def publish_post_now(
    post_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    post = db.query(Post).filter(Post.id == post_id, Post.user_id == current_user.id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    updated = execute_publish(post, db)
    return attach_media_url(updated, db)

@router.delete("/{post_id}")
def delete_post(
    post_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    post = db.query(Post).filter(Post.id == post_id, Post.user_id == current_user.id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    db.delete(post)
    db.commit()
    return {"status": "deleted", "id": post_id}
