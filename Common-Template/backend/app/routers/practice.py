"""Interview practice questions, drafts, and neutral feedback endpoints."""

from fastapi import APIRouter, Depends

from ..auth import AuthenticatedUser, get_current_user
from ..config import Settings, get_settings
from ..models import (
    PracticeDraftUpsertRequest,
    PracticeFeedbackRequest,
    PracticeFeedbackResponse,
)
from ..repository import SupabaseRepository
from ..services import evaluate_practice_answer, INTERVIEW_QUESTIONS

router = APIRouter(prefix="/api/v1/practice", tags=["practice"])


@router.get("/questions")
async def list_questions() -> list[dict]:
    return INTERVIEW_QUESTIONS


@router.post("/feedback", response_model=PracticeFeedbackResponse)
async def get_feedback(payload: PracticeFeedbackRequest) -> PracticeFeedbackResponse:
    return evaluate_practice_answer(payload.draftAnswer, payload.targetRole)


@router.put("/drafts")
async def upsert_draft(
    payload: PracticeDraftUpsertRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> dict:
    repo = SupabaseRepository(settings, user)
    rows = await repo.request(
        "POST",
        "practice_drafts",
        params={"on_conflict": "user_id,question_id"},
        json={
            "user_id": user.user_id,
            "question_id": payload.questionId,
            "career_break_id": payload.careerBreakId,
            "draft_answer": payload.draftAnswer.strip(),
        },
        prefer="resolution=merge-duplicates,return=representation",
    )
    return rows[0] if rows else {}
