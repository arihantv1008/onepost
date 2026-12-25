import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey
from app.db.database import Base

class SocialAccount(Base):
    __tablename__ = "social_accounts"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    platform = Column(String, nullable=False)  # instagram, twitter, youtube, facebook
    account_handle = Column(String, nullable=False)
    is_connected = Column(Boolean, default=True)
    connected_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
