"""Unit & contract tests for Resumenest FastAPI services and routes."""

from datetime import date, timedelta
import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.main import app
from app.models import CareerBreakCreateRequest, CareerBreakResponse, GenerateExplanationRequest
from app.services import evaluate_practice_answer, generate_explanation


def test_date_validation_rejects_future_and_inverted_ranges() -> None:
    tomorrow = date.today() + timedelta(days=1)
    with pytest.raises(ValidationError):
        CareerBreakCreateRequest(title="Future break", startDate=tomorrow, isOngoing=True)

    with pytest.raises(ValidationError):
        CareerBreakCreateRequest(
            title="Inverted break",
            startDate=date(2024, 6, 1),
            endDate=date(2024, 1, 1),
            isOngoing=False,
        )

    with pytest.raises(ValidationError):
        CareerBreakCreateRequest(
            title="Missing end date",
            startDate=date(2024, 1, 1),
            isOngoing=False,
        )


def test_ongoing_break_clears_end_date() -> None:
    req = CareerBreakCreateRequest(
        title="Current pause",
        startDate=date(2024, 3, 1),
        endDate=date(2024, 5, 1),
        isOngoing=True,
    )
    assert req.endDate is None


def test_explanation_never_invents_activities() -> None:
    entry = CareerBreakResponse(
        id="2a4004d0-76b5-48a3-86f9-1892e4ae31f5",
        userId="5cbe0080-4423-4ee2-8e61-8cbaad8db0b2",
        title="Family break",
        startDate=date(2023, 1, 1),
        endDate=date(2023, 9, 1),
        isOngoing=False,
        category="family_responsibilities",
        activitiesAndSkills=[],
    )
    result = generate_explanation([entry], "interview_spoken", "concise", "professional")
    assert result.activitiesSentence == ""
    assert "course" not in result.fullText.lower()
    assert "certified" not in result.fullText.lower()
    assert "Jan 2023" in result.contextSentence


def test_explanation_multiple_breaks_remain_distinct() -> None:
    b1 = CareerBreakResponse(
        id="2a4004d0-76b5-48a3-86f9-1892e4ae31f5",
        userId="5cbe0080-4423-4ee2-8e61-8cbaad8db0b2",
        title="Relocation",
        startDate=date(2021, 1, 1),
        endDate=date(2021, 4, 1),
        isOngoing=False,
        category="relocation",
    )
    b2 = CareerBreakResponse(
        id="1fb4ee7a-6dd1-4d15-b349-b97ec9ebcbab",
        userId="5cbe0080-4423-4ee2-8e61-8cbaad8db0b2",
        title="Study",
        startDate=date(2023, 2, 1),
        endDate=date(2023, 8, 1),
        isOngoing=False,
        category="education_upskilling",
        activitiesAndSkills=["SQL fundamentals"],
    )
    result = generate_explanation([b2, b1], "resume_gap", "detailed", "professional")
    assert "2021" in result.contextSentence and "2023" in result.contextSentence
    assert "SQL fundamentals" in result.activitiesSentence
    assert result.contextSentence.index("2021") < result.contextSentence.index("2023")


def test_generation_request_requires_unique_uuid_break_ids() -> None:
    break_id = "2a4004d0-76b5-48a3-86f9-1892e4ae31f5"
    with pytest.raises(ValidationError):
        GenerateExplanationRequest(careerBreakIds=["not-a-uuid"])
    with pytest.raises(ValidationError):
        GenerateExplanationRequest(careerBreakIds=[break_id, break_id])


def test_protected_route_rejects_missing_bearer_token() -> None:
    with TestClient(app) as client:
        response = client.get("/api/v1/profile")
    assert response.status_code == 401
    assert response.json()["detail"] == "Missing Authorization bearer token."


def test_feedback_is_neutral_and_flags_oversharing_or_apology() -> None:
    apology = evaluate_practice_answer(
        "I am sorry for the gap, I am ready to return to work in a team role soon."
    )
    honesty = next(p for p in apology.points if p.dimension == "Honesty")
    assert honesty.status == "suggestion"

    overshare = evaluate_practice_answer(
        "I stepped back due to a diagnosis and am ready to contribute to my next role."
    )
    honesty2 = next(p for p in overshare.points if p.dimension == "Honesty")
    assert honesty2.status == "suggestion"
    assert "diagnosis" in honesty2.message

    clean = evaluate_practice_answer(
        "From Jan 2024 to Jun 2024, I took a planned career break for family responsibilities. "
        "That chapter is complete, and I am now ready to return to work and contribute consistently."
    )
    assert all(p.status == "strong" for p in clean.points)
