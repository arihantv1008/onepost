from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class PostTargetCreate(BaseModel):
    platform: str
    caption: Optional[str] = None

class PostTargetResponse(BaseModel):
    id: str
    platform: str
    caption: Optional[str]
    status: str
    platform_post_id: Optional[str]
    error_message: Optional[str]

    class Config:
        from_attributes = True

class PostCreate(BaseModel):
    title: Optional[str] = None
    media_id: Optional[str] = None
    scheduled_at: Optional[datetime] = None
    targets: List[PostTargetCreate]

class PostResponse(BaseModel):
    id: str
    user_id: str
    media_id: Optional[str]
    media_url: Optional[str] = None
    title: Optional[str]
    status: str
    scheduled_at: Optional[datetime]
    created_at: datetime
    targets: List[PostTargetResponse]

    class Config:
        from_attributes = True
