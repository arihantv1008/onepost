from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime

from app.db.database import get_db, engine, Base
from app.api.deps import get_current_user
from app.models.user import User
from app.models.social_account import SocialAccount

# Ensure table exists in SQLite
Base.metadata.create_all(bind=engine)

router = APIRouter(prefix="/accounts", tags=["Social Accounts"])

class AccountConnectRequest(BaseModel):
    platform: str
    account_handle: str

class AccountResponse(BaseModel):
    id: str
    platform: str
    account_handle: str
    is_connected: bool
    connected_at: datetime

    class Config:
        from_attributes = True

@router.get("/", response_model=List[AccountResponse])
def list_connected_accounts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(SocialAccount).filter(SocialAccount.user_id == current_user.id).all()

@router.post("/connect", response_model=AccountResponse)
def connect_account(
    req: AccountConnectRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    platform = req.platform.lower()
    existing = (
        db.query(SocialAccount)
        .filter(SocialAccount.user_id == current_user.id, SocialAccount.platform == platform)
        .first()
    )
    if existing:
        existing.account_handle = req.account_handle
        existing.is_connected = True
        db.commit()
        db.refresh(existing)
        return existing

    new_acc = SocialAccount(
        user_id=current_user.id,
        platform=platform,
        account_handle=req.account_handle,
        is_connected=True
    )
    db.add(new_acc)
    db.commit()
    db.refresh(new_acc)
    return new_acc

@router.delete("/{platform}")
def disconnect_account(
    platform: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    acc = (
        db.query(SocialAccount)
        .filter(SocialAccount.user_id == current_user.id, SocialAccount.platform == platform.lower())
        .first()
    )
    if not acc:
        raise HTTPException(status_code=404, detail="Account not connected")
    db.delete(acc)
    db.commit()
    return {"status": "disconnected", "platform": platform.lower()}
