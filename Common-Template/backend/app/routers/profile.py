"""Profile endpoints scoped to the authenticated user."""

from fastapi import APIRouter, Depends, HTTPException, Response, status

from ..auth import AuthenticatedUser, get_current_user
from ..config import Settings, get_settings
from ..models import ProfileResponse, ProfileUpdateRequest
from ..repository import SupabaseRepository

router = APIRouter(prefix="/api/v1/profile", tags=["profile"])


def _to_response(row: dict, email: str) -> ProfileResponse:
    return ProfileResponse(
        id=row["id"],
        email=email,
        fullName=row.get("full_name", ""),
        targetRole=row.get("target_role", ""),
        preferredTone=row.get("preferred_tone", "professional"),
        onboardingCompleted=bool(row.get("onboarding_completed", False)),
        createdAt=row.get("created_at"),
        updatedAt=row.get("updated_at"),
    )


@router.get("", response_model=ProfileResponse)
async def get_profile(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> ProfileResponse:
    repo = SupabaseRepository(settings, user)
    rows = await repo.request("GET", "profiles", params={"id": f"eq.{user.user_id}", "select": "*"})
    if not rows:
        rows = await repo.request(
            "POST",
            "profiles",
            json={"id": user.user_id, "full_name": ""},
            prefer="resolution=merge-duplicates,return=representation",
        )
        return _to_response(rows[0], user.email)
    return _to_response(rows[0], user.email)


@router.put("", response_model=ProfileResponse)
async def update_profile(
    payload: ProfileUpdateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> ProfileResponse:
    repo = SupabaseRepository(settings, user)
    patch: dict = {}
    if payload.fullName is not None:
        patch["full_name"] = payload.fullName.strip()
    if payload.targetRole is not None:
        patch["target_role"] = payload.targetRole.strip()
    if payload.preferredTone is not None:
        patch["preferred_tone"] = payload.preferredTone
    if payload.onboardingCompleted is not None:
        patch["onboarding_completed"] = payload.onboardingCompleted

    rows = await repo.request(
        "PATCH",
        "profiles",
        params={"id": f"eq.{user.user_id}"},
        json=patch,
    )
    if not rows:
        rows = await repo.request(
            "POST",
            "profiles",
            params={"on_conflict": "id"},
            json={"id": user.user_id, **patch},
            prefer="resolution=merge-duplicates,return=representation",
        )
    if not rows:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to update profile.",
        )
    return _to_response(rows[0], user.email)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
async def delete_account(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> Response:
    repo = SupabaseRepository(settings, user)
    await repo.rpc("delete_own_account")
    return Response(status_code=status.HTTP_204_NO_CONTENT)
