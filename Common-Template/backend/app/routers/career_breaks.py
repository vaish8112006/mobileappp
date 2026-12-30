"""Career-break CRUD endpoints strictly scoped by RLS to the authenticated user."""

from fastapi import APIRouter, Depends, HTTPException, Response, status

from ..auth import AuthenticatedUser, get_current_user
from ..config import Settings, get_settings
from ..models import (
    CareerBreakCreateRequest,
    CareerBreakResponse,
    CareerBreakUpdateRequest,
)
from ..repository import SupabaseRepository

router = APIRouter(prefix="/api/v1/career-breaks", tags=["career-breaks"])


def map_break_row(row: dict) -> CareerBreakResponse:
    return CareerBreakResponse(
        id=row["id"],
        userId=row["user_id"],
        title=row["title"],
        startDate=row["start_date"],
        endDate=row.get("end_date"),
        isOngoing=bool(row.get("is_ongoing", False)),
        category=row.get("category"),
        customCategoryLabel=row.get("custom_category_label", ""),
        description=row.get("description", ""),
        activitiesAndSkills=row.get("activities_and_skills") or [],
        notes=row.get("notes", ""),
        createdAt=row.get("created_at"),
        updatedAt=row.get("updated_at"),
    )


def _to_db_payload(payload: CareerBreakCreateRequest | CareerBreakUpdateRequest) -> dict:
    return {
        "title": payload.title.strip(),
        "start_date": payload.startDate.isoformat(),
        "end_date": None if payload.isOngoing else payload.endDate.isoformat(),  # type: ignore[union-attr]
        "is_ongoing": payload.isOngoing,
        "category": payload.category,
        "custom_category_label": payload.customCategoryLabel.strip(),
        "description": payload.description.strip(),
        "activities_and_skills": payload.activitiesAndSkills,
        "notes": payload.notes.strip(),
    }


@router.get("", response_model=list[CareerBreakResponse])
async def list_career_breaks(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> list[CareerBreakResponse]:
    repo = SupabaseRepository(settings, user)
    rows = await repo.request(
        "GET",
        "career_breaks",
        params={"order": "start_date.asc", "select": "*"},
    )
    return [map_break_row(r) for r in (rows or [])]


@router.post("", response_model=CareerBreakResponse, status_code=status.HTTP_201_CREATED)
async def create_career_break(
    payload: CareerBreakCreateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> CareerBreakResponse:
    repo = SupabaseRepository(settings, user)
    body = _to_db_payload(payload)
    body["user_id"] = user.user_id
    rows = await repo.request("POST", "career_breaks", json=body)
    return map_break_row(rows[0])


@router.put("/{break_id}", response_model=CareerBreakResponse)
async def update_career_break(
    break_id: str,
    payload: CareerBreakUpdateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> CareerBreakResponse:
    repo = SupabaseRepository(settings, user)
    rows = await repo.request(
        "PATCH",
        "career_breaks",
        params={"id": f"eq.{break_id}", "user_id": f"eq.{user.user_id}"},
        json=_to_db_payload(payload),
    )
    if not rows:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Career break not found.")
    return map_break_row(rows[0])


@router.delete("/{break_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_career_break(
    break_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> Response:
    repo = SupabaseRepository(settings, user)
    await repo.request(
        "DELETE",
        "career_breaks",
        params={"id": f"eq.{break_id}", "user_id": f"eq.{user.user_id}"},
        prefer="return=minimal",
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
