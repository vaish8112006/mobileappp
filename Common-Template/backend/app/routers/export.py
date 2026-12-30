"""User data export endpoint (own records only)."""

from datetime import datetime, timezone
from fastapi import APIRouter, Depends

from ..auth import AuthenticatedUser, get_current_user
from ..config import Settings, get_settings
from ..repository import SupabaseRepository

router = APIRouter(prefix="/api/v1/export", tags=["export"])


@router.get("")
async def export_my_data(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> dict:
    repo = SupabaseRepository(settings, user)
    profile = await repo.request("GET", "profiles", params={"id": f"eq.{user.user_id}", "select": "*"})
    breaks = await repo.request("GET", "career_breaks", params={"order": "start_date.asc", "select": "*"})
    explanations = await repo.request("GET", "saved_explanations", params={"order": "updated_at.desc", "select": "*"})
    drafts = await repo.request("GET", "practice_drafts", params={"select": "*"})
    return {
        "app": "Resumenest",
        "exportedAt": datetime.now(timezone.utc).isoformat(),
        "profile": profile[0] if profile else None,
        "careerBreaks": breaks or [],
        "savedExplanations": explanations or [],
        "practiceDrafts": drafts or [],
    }
