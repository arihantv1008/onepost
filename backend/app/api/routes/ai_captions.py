import os
import json
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from google import genai
from google.genai import types
from app.api.deps import get_current_user
from app.models.user import User

load_dotenv()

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
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key or api_key == "PASTE_YOUR_GEMINI_API_KEY_HERE":
        raise HTTPException(status_code=500, detail="Add a valid GEMINI_API_KEY in backend/.env")

    client = genai.Client(api_key=api_key)
    prompt = (
        f"Write 4 distinct social media captions about: '{req.topic.strip()}'. "
        f"Tone: {req.tone}. "
        "Rules: Instagram must include a strong hook, clean line breaks, and 4 relevant hashtags. "
        "Twitter (X) must be punchy and strictly under 260 characters. "
        "YouTube must include an SEO-friendly video title on line 1 followed by a concise description. "
        "Facebook should be conversational and encourage comments."
    )

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=CaptionResponse,
            ),
        )
        data = json.loads(response.text)
        return CaptionResponse(**data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Gemini API error: {str(e)}")
