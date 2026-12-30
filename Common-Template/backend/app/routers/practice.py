"""Interview practice questions, drafts, and neutral feedback endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status

from ..auth import AuthenticatedUser, get_current_user
from ..config import Settings, get_settings
from ..models import (
    PracticeDraftResponse,
    PracticeDraftUpsertRequest,
    PracticeFeedbackRequest,
    PracticeFeedbackResponse,
    PracticeQuestionResponse,
)
from ..repository import SupabaseRepository
from ..services import INTERVIEW_QUESTIONS, evaluate_practice_answer

router = APIRouter(prefix="/api/v1/practice", tags=["practice"])


def _map_draft(row: dict) -> PracticeDraftResponse:
    return PracticeDraftResponse(
        id=row["id"],
        questionId=row["question_id"],
        careerBreakId=row.get("career_break_id"),
        draftAnswer=row.get("draft_answer", ""),
        createdAt=row.get("created_at"),
        updatedAt=row.get("updated_at"),
    )


@router.get("/questions", response_model=list[PracticeQuestionResponse])
async def list_questions() -> list[PracticeQuestionResponse]:
    return [PracticeQuestionResponse(**question) for question in INTERVIEW_QUESTIONS]


@router.post("/feedback", response_model=PracticeFeedbackResponse)
async def get_feedback(
    payload: PracticeFeedbackRequest,
    _user: AuthenticatedUser = Depends(get_current_user),
) -> PracticeFeedbackResponse:
    return evaluate_practice_answer(payload.draftAnswer, payload.targetRole)


@router.get("/drafts", response_model=list[PracticeDraftResponse])
async def list_drafts(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> list[PracticeDraftResponse]:
    repo = SupabaseRepository(settings, user)
    rows = await repo.request(
        "GET",
        "practice_drafts",
        params={"order": "updated_at.desc", "select": "*"},
    )
    latest_by_scope: dict[tuple[str, str | None], dict] = {}
    for row in rows or []:
        scope = (row["question_id"], row.get("career_break_id"))
        latest_by_scope.setdefault(scope, row)
    return [_map_draft(row) for row in latest_by_scope.values()]


@router.put("/drafts", response_model=PracticeDraftResponse)
async def upsert_draft(
    payload: PracticeDraftUpsertRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> PracticeDraftResponse:
    repo = SupabaseRepository(settings, user)
    if payload.careerBreakId is not None:
        breaks = await repo.request(
            "GET",
            "career_breaks",
            params={
                "id": f"eq.{payload.careerBreakId}",
                "select": "id",
                "limit": "1",
            },
        )
        if not breaks:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Career break not found.",
            )
        rows = await repo.request(
            "POST",
            "practice_drafts",
            params={"on_conflict": "user_id,question_id,career_break_id"},
            json={
                "user_id": user.user_id,
                "question_id": payload.questionId,
                "career_break_id": str(payload.careerBreakId),
                "draft_answer": payload.draftAnswer.strip(),
            },
            prefer="resolution=merge-duplicates,return=representation",
        )
        return _map_draft(rows[0])

    existing = await repo.request(
        "GET",
        "practice_drafts",
        params={
            "question_id": f"eq.{payload.questionId}",
            "career_break_id": "is.null",
            "select": "id",
            "order": "updated_at.desc",
            "limit": "1",
        },
    )
    body = {"draft_answer": payload.draftAnswer.strip()}
    if existing:
        rows = await repo.request(
            "PATCH",
            "practice_drafts",
            params={"id": f"eq.{existing[0]['id']}"},
            json=body,
        )
    else:
        rows = await repo.request(
            "POST",
            "practice_drafts",
            json={
                "user_id": user.user_id,
                "question_id": payload.questionId,
                "career_break_id": None,
                **body,
            },
        )
    return _map_draft(rows[0])
