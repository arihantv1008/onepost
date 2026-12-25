from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import Optional
from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter(prefix="/ai", tags=["AI Assistant"])

class CaptionRequest(BaseModel):
    topic: str
    tone: Optional[str] = "engaging"

class CaptionResponse(BaseModel):
    instagram: str
    twitter: str
    youtube: str
    facebook: str

@router.post("/generate-captions", response_model=CaptionResponse)
def generate_platform_captions(
    req: CaptionRequest,
    current_user: User = Depends(get_current_user)
):
    topic = req.topic.strip() or "our latest update"
    tag_base = "".join(word.capitalize() for word in topic.split()[:3] if word.isalnum()) or "OnePost"

    return CaptionResponse(
        instagram=f"✨ {topic} — captured and shared in one click!\n\nDrop your thoughts in the comments below 👇\n\n#{tag_base} #CreatorEconomy #ContentCreation #OnePost",
        twitter=f"🚀 {topic}\n\nBuilt to share everywhere at once. What do you think? 👇 #{tag_base}",
        youtube=f"{topic} | Full Walkthrough & Behind the Scenes\n\nIn this video, we dive into {topic}. Don't forget to like, subscribe, and share your feedback in the comments!",
        facebook=f"Excited to share this with everyone: {topic}! Let us know what you think in the comments and share with someone who would enjoy this."
    )
