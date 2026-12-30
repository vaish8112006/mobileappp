"""Explanation generation and saved-explanations CRUD endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response, status

from ..auth import AuthenticatedUser, get_current_user
from ..config import Settings, get_settings
from ..models import (
    GenerateExplanationRequest,
    GeneratedExplanationResponse,
    SavedExplanationCreateRequest,
    SavedExplanationResponse,
)
from ..repository import SupabaseRepository
from ..services import generate_explanation
from .career_breaks import map_break_row

router = APIRouter(prefix="/api/v1/explanations", tags=["explanations"])


def _map_explanation(row: dict) -> SavedExplanationResponse:
    return SavedExplanationResponse(
        id=row["id"],
        userId=row["user_id"],
        careerBreakIds=row.get("career_break_ids") or [],
        label=row.get("label", ""),
        format=row["format"],
        length=row["length"],
        tone=row["tone"],
        contextSentence=row.get("context_sentence", ""),
        activitiesSentence=row.get("activities_sentence", ""),
        readinessSentence=row.get("readiness_sentence", ""),
        transitionSentence=row.get("transition_sentence", ""),
        fullText=row["full_text"],
        createdAt=row.get("created_at"),
        updatedAt=row.get("updated_at"),
    )


@router.get("", response_model=list[SavedExplanationResponse])
async def list_explanations(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> list[SavedExplanationResponse]:
    repo = SupabaseRepository(settings, user)
    rows = await repo.request(
        "GET",
        "saved_explanations",
        params={"order": "updated_at.desc", "select": "*"},
    )
    return [_map_explanation(r) for r in (rows or [])]


@router.post("/generate", response_model=GeneratedExplanationResponse)
async def build_explanation(
    payload: GenerateExplanationRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> GeneratedExplanationResponse:
    repo = SupabaseRepository(settings, user)
    requested_ids = [str(break_id) for break_id in payload.careerBreakIds]
    id_filter = f"in.({','.join(requested_ids)})"
    rows = await repo.request(
        "GET",
        "career_breaks",
        params={
            "id": id_filter,
            "user_id": f"eq.{user.user_id}",
            "select": "*",
        },
    )
    breaks = [map_break_row(r) for r in (rows or [])]
    if len(breaks) != len(requested_ids):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No matching career-break entries found for this account.",
        )
    return generate_explanation(
        breaks=breaks,
        fmt=payload.format,
        length=payload.length,
        tone=payload.tone,
        target_role=payload.targetRole,
    )


@router.post("", response_model=SavedExplanationResponse, status_code=status.HTTP_201_CREATED)
async def save_explanation(
    payload: SavedExplanationCreateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> SavedExplanationResponse:
    repo = SupabaseRepository(settings, user)
    requested_ids = [str(break_id) for break_id in payload.careerBreakIds]
    owned_breaks = await repo.request(
        "GET",
        "career_breaks",
        params={
            "id": f"in.({','.join(requested_ids)})",
            "user_id": f"eq.{user.user_id}",
            "select": "id",
        },
    )
    if len(owned_breaks or []) != len(requested_ids):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="One or more career-break entries were not found for this account.",
        )
    rows = await repo.request(
        "POST",
        "saved_explanations",
        json={
            "user_id": user.user_id,
            "career_break_ids": payload.careerBreakIds,
            "label": payload.label.strip(),
            "format": payload.format,
            "length": payload.length,
            "tone": payload.tone,
            "context_sentence": payload.contextSentence.strip(),
            "activities_sentence": payload.activitiesSentence.strip(),
            "readiness_sentence": payload.readinessSentence.strip(),
            "transition_sentence": payload.transitionSentence.strip(),
            "full_text": payload.fullText.strip(),
        },
    )
    return _map_explanation(rows[0])


@router.delete("/{explanation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_explanation(
    explanation_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> Response:
    repo = SupabaseRepository(settings, user)
    await repo.request(
        "DELETE",
        "saved_explanations",
        params={"id": f"eq.{explanation_id}", "user_id": f"eq.{user.user_id}"},
        prefer="return=minimal",
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
