"""Pydantic v2 request and response schemas for Resumenest API."""

from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, model_validator

CareerBreakCategory = Literal[
    "family_responsibilities",
    "health_wellbeing",
    "education_upskilling",
    "job_search",
    "relocation",
    "travel_projects",
    "caregiving",
    "other",
]
ExplanationFormat = Literal["resume_gap", "job_application", "interview_spoken"]
ExplanationLength = Literal["concise", "detailed"]
ExplanationTone = Literal["professional", "simple", "confident", "warm"]


class APIModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class ProfileResponse(APIModel):
    id: str
    email: str = ""
    fullName: str = ""
    targetRole: str = ""
    preferredTone: ExplanationTone = "professional"
    onboardingCompleted: bool = False
    createdAt: datetime | None = None
    updatedAt: datetime | None = None


class ProfileUpdateRequest(APIModel):
    fullName: str | None = Field(default=None, max_length=120)
    targetRole: str | None = Field(default=None, max_length=120)
    preferredTone: ExplanationTone | None = None
    onboardingCompleted: bool | None = None

    @model_validator(mode="after")
    def require_update_fields(self) -> "ProfileUpdateRequest":
        if not self.model_fields_set:
            raise ValueError("Provide at least one profile field to update.")
        return self


class CareerBreakBase(APIModel):
    title: str = Field(..., min_length=1, max_length=120)
    startDate: date
    endDate: date | None = None
    isOngoing: bool = False
    category: CareerBreakCategory | None = None
    customCategoryLabel: str = Field(default="", max_length=80)
    description: str = Field(default="", max_length=2000)
    activitiesAndSkills: list[Annotated[str, Field(max_length=120)]] = Field(
        default_factory=list,
        max_length=100,
    )
    notes: str = Field(default="", max_length=2000)

    @model_validator(mode="after")
    def validate_dates(self) -> "CareerBreakBase":
        if not self.title.strip():
            raise ValueError("Title cannot be blank.")
        today = date.today()
        if self.startDate > today:
            raise ValueError("Start date cannot be in the future.")
        if self.isOngoing:
            self.endDate = None
        else:
            if self.endDate is None:
                raise ValueError("End date is required unless isOngoing is true.")
            if self.endDate < self.startDate:
                raise ValueError("End date cannot be earlier than start date.")
            if self.endDate > today:
                raise ValueError("End date cannot be in the future.")
        self.activitiesAndSkills = [a.strip() for a in self.activitiesAndSkills if a.strip()]
        return self


class CareerBreakCreateRequest(CareerBreakBase):
    pass


class CareerBreakUpdateRequest(CareerBreakBase):
    pass


class CareerBreakResponse(CareerBreakBase):
    id: UUID
    userId: UUID
    createdAt: datetime | None = None
    updatedAt: datetime | None = None


class GenerateExplanationRequest(APIModel):
    careerBreakIds: list[UUID] = Field(..., min_length=1, max_length=20)
    format: ExplanationFormat = "interview_spoken"
    length: ExplanationLength = "concise"
    tone: ExplanationTone = "professional"
    targetRole: str = Field(default="", max_length=120)

    @model_validator(mode="after")
    def require_unique_break_ids(self) -> "GenerateExplanationRequest":
        if len(set(self.careerBreakIds)) != len(self.careerBreakIds):
            raise ValueError("Career-break IDs must be unique.")
        return self


class GeneratedExplanationResponse(APIModel):
    contextSentence: str
    activitiesSentence: str
    readinessSentence: str
    transitionSentence: str
    fullText: str


class SavedExplanationCreateRequest(APIModel):
    careerBreakIds: list[UUID] = Field(..., min_length=1, max_length=20)
    label: str = Field(default="", max_length=140)
    format: ExplanationFormat
    length: ExplanationLength
    tone: ExplanationTone
    contextSentence: str = ""
    activitiesSentence: str = ""
    readinessSentence: str = ""
    transitionSentence: str = ""
    fullText: str = Field(..., min_length=1, max_length=6000)

    @model_validator(mode="after")
    def validate_saved_explanation(self) -> "SavedExplanationCreateRequest":
        if len(set(self.careerBreakIds)) != len(self.careerBreakIds):
            raise ValueError("Career-break IDs must be unique.")
        if not self.fullText.strip():
            raise ValueError("Explanation text cannot be blank.")
        return self


class SavedExplanationResponse(SavedExplanationCreateRequest):
    id: UUID
    userId: UUID
    createdAt: datetime | None = None
    updatedAt: datetime | None = None


class PracticeDraftUpsertRequest(APIModel):
    questionId: str = Field(..., min_length=1, max_length=80)
    careerBreakId: UUID | None = None
    draftAnswer: str = Field(default="", max_length=6000)


class PracticeFeedbackRequest(APIModel):
    draftAnswer: str = Field(default="", max_length=6000)
    targetRole: str = Field(default="", max_length=120)


class PracticeDraftResponse(APIModel):
    id: UUID
    questionId: str
    careerBreakId: UUID | None = None
    draftAnswer: str
    createdAt: datetime | None = None
    updatedAt: datetime | None = None


class PracticeQuestionResponse(APIModel):
    id: str
    prompt: str
    focus: str
    tip: str


class FeedbackPoint(APIModel):
    dimension: Literal["Clarity", "Relevance", "Honesty", "Conciseness"]
    status: Literal["strong", "suggestion"]
    message: str


class PracticeFeedbackResponse(APIModel):
    points: list[FeedbackPoint]
    wordCount: int
    estimatedSeconds: int
    summary: str


class ExportResponse(APIModel):
    app: Literal["Resumenest"]
    exportedAt: datetime
    profile: ProfileResponse | None = None
    careerBreaks: list[CareerBreakResponse]
    savedExplanations: list[SavedExplanationResponse]
    practiceDrafts: list[PracticeDraftResponse]
