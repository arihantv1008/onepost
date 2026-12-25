import uuid
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, Text, func
from sqlalchemy.orm import relationship
from app.db.database import Base

class MediaFile(Base):
    __tablename__ = "media_files"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    file_url = Column(Text, nullable=False)
    mime_type = Column(String(100), nullable=True)
    file_size = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Post(Base):
    __tablename__ = "posts"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    media_id = Column(String(36), ForeignKey("media_files.id"), nullable=True)
    title = Column(String(255), nullable=True)
    status = Column(String(30), default="draft")  # draft, scheduled, publishing, published, failed
    scheduled_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    targets = relationship("PostTarget", back_populates="post", cascade="all, delete-orphan")

class PostTarget(Base):
    __tablename__ = "post_targets"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    post_id = Column(String(36), ForeignKey("posts.id"), nullable=False)
    platform = Column(String(30), nullable=False)  # instagram, facebook, youtube, twitter
    caption = Column(Text, nullable=True)
    status = Column(String(30), default="pending")  # pending, publishing, published, failed
    platform_post_id = Column(String(255), nullable=True)
    error_message = Column(Text, nullable=True)
    published_at = Column(DateTime(timezone=True), nullable=True)

    post = relationship("Post", back_populates="targets")
