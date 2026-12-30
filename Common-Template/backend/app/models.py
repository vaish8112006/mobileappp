"""Pydantic v2 request and response schemas for Resumenest API."""

from datetime import date, datetime
from typing import Literal
from pydantic import BaseModel, Field, model_validator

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


class ProfileResponse(BaseModel):
    id: str
    email: str = ""
    fullName: str = ""
    targetRole: str = ""
    preferredTone: ExplanationTone = "professional"
    onboardingCompleted: bool = False
    updatedAt: datetime | None = None


class ProfileUpdateRequest(BaseModel):
    fullName: str | None = Field(default=None, max_length=120)
    targetRole: str | None = Field(default=None, max_length=120)
    preferredTone: ExplanationTone | None = None
    onboardingCompleted: bool | None = None


class CareerBreakBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    startDate: date
    endDate: date | None = None
    isOngoing: bool = False
    category: CareerBreakCategory | None = None
    customCategoryLabel: str = Field(default="", max_length=80)
    description: str = Field(default="", max_length=2000)
    activitiesAndSkills: list[str] = Field(default_factory=list)
    notes: str = Field(default="", max_length=2000)

    @model_validator(mode="after")
    def validate_dates(self) -> "CareerBreakBase":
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
    id: str
    userId: str
    createdAt: datetime | None = None
    updatedAt: datetime | None = None


class GenerateExplanationRequest(BaseModel):
    careerBreakIds: list[str] = Field(..., min_length=1)
    format: ExplanationFormat = "interview_spoken"
    length: ExplanationLength = "concise"
    tone: ExplanationTone = "professional"
    targetRole: str = Field(default="", max_length=120)


class GeneratedExplanationResponse(BaseModel):
    contextSentence: str
    activitiesSentence: str
    readinessSentence: str
    transitionSentence: str
    fullText: str


class SavedExplanationCreateRequest(BaseModel):
    careerBreakIds: list[str] = Field(..., min_length=1)
    label: str = Field(default="", max_length=140)
    format: ExplanationFormat
    length: ExplanationLength
    tone: ExplanationTone
    contextSentence: str = ""
    activitiesSentence: str = ""
    readinessSentence: str = ""
    transitionSentence: str = ""
    fullText: str = Field(..., min_length=1, max_length=6000)


class SavedExplanationResponse(SavedExplanationCreateRequest):
    id: str
    userId: str
    createdAt: datetime | None = None
    updatedAt: datetime | None = None


class PracticeDraftUpsertRequest(BaseModel):
    questionId: str = Field(..., min_length=1, max_length=80)
    careerBreakId: str | None = None
    draftAnswer: str = Field(default="", max_length=6000)


class PracticeFeedbackRequest(BaseModel):
    draftAnswer: str = Field(default="", max_length=6000)
    targetRole: str = Field(default="", max_length=120)


class FeedbackPoint(BaseModel):
    dimension: Literal["Clarity", "Relevance", "Honesty", "Conciseness"]
    status: Literal["strong", "suggestion"]
    message: str


class PracticeFeedbackResponse(BaseModel):
    points: list[FeedbackPoint]
    wordCount: int
    estimatedSeconds: int
    summary: str
