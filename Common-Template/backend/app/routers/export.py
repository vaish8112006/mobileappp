"""User data export endpoint (own records only)."""

from datetime import datetime, timezone
from fastapi import APIRouter, Depends

from ..auth import AuthenticatedUser, get_current_user
from ..config import Settings, get_settings
from ..models import ExportResponse
from ..repository import SupabaseRepository
from .career_breaks import map_break_row
from .explanations import _map_explanation
from .practice import _map_draft
from .profile import _to_response

router = APIRouter(prefix="/api/v1/export", tags=["export"])


@router.get("", response_model=ExportResponse)
async def export_my_data(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> ExportResponse:
    repo = SupabaseRepository(settings, user)
    profile = await repo.request("GET", "profiles", params={"id": f"eq.{user.user_id}", "select": "*"})
    breaks = await repo.request("GET", "career_breaks", params={"order": "start_date.asc", "select": "*"})
    explanations = await repo.request("GET", "saved_explanations", params={"order": "updated_at.desc", "select": "*"})
    drafts = await repo.request("GET", "practice_drafts", params={"select": "*"})
    return ExportResponse(
        app="Resumenest",
        exportedAt=datetime.now(timezone.utc),
        profile=_to_response(profile[0], user.email) if profile else None,
        careerBreaks=[map_break_row(row) for row in (breaks or [])],
        savedExplanations=[_map_explanation(row) for row in (explanations or [])],
        practiceDrafts=[_map_draft(row) for row in (drafts or [])],
    )
