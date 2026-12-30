"""Honest, user-data-only explanation builder and neutral practice feedback."""

from .models import (
    CareerBreakResponse,
    ExplanationFormat,
    ExplanationLength,
    ExplanationTone,
    FeedbackPoint,
    GeneratedExplanationResponse,
    PracticeFeedbackResponse,
)

CATEGORY_PHRASES: dict[str, str] = {
    "family_responsibilities": "personal and family responsibilities",
    "health_wellbeing": "a planned personal wellbeing break",
    "education_upskilling": "focused education and skill development",
    "job_search": "a deliberate career search and transition",
    "relocation": "a planned relocation",
    "travel_projects": "travel and independent personal projects",
    "caregiving": "family caregiving responsibilities",
    "other": "a planned career break",
}

INTERVIEW_QUESTIONS = [
    {
        "id": "explain_gap",
        "prompt": "Can you explain this gap in your resume?",
        "focus": "Brief, calm context followed by a positive return to work.",
        "tip": "Keep the personal context concise and pivot naturally toward the role.",
    },
    {
        "id": "during_period",
        "prompt": "What did you do during this period?",
        "focus": "Share only the activities, routines, or learning you actually did.",
        "tip": "Honest, steady answers carry more credibility than overstating accomplishments.",
    },
    {
        "id": "ready_to_return",
        "prompt": "Why are you ready to return to work now?",
        "focus": "Express readiness, stability, and forward focus.",
        "tip": "A clear one-line transition reassures interviewers that the timing works.",
    },
    {
        "id": "staying_current",
        "prompt": "How did you keep your skills relevant or stay prepared?",
        "focus": "Highlight any skills, projects, reading, or transferable strengths you recorded.",
        "tip": "If you focused entirely on personal needs, it is completely okay to say so plainly.",
    },
    {
        "id": "multiple_breaks",
        "prompt": "I noticed more than one pause on your timeline. How do you view your path?",
        "focus": "Frame each pause distinctly and tie them back to your ongoing direction.",
        "tip": "Treat each period separately and avoid apologizing for your timeline.",
    },
]


def _format_range(entry: CareerBreakResponse) -> str:
    start = entry.startDate.strftime("%b %Y")
    if entry.isOngoing or entry.endDate is None:
        return f"{start} – Present"
    return f"{start} – {entry.endDate.strftime('%b %Y')}"


def _reason_phrase(entry: CareerBreakResponse) -> str:
    custom = entry.customCategoryLabel.strip()
    if entry.category == "other" and custom:
        return custom
    if entry.category and entry.category in CATEGORY_PHRASES:
        return CATEGORY_PHRASES[entry.category]
    return custom or "a planned career break"


def _join_natural(items: list[str]) -> str:
    cleaned = [i.strip() for i in items if i.strip()]
    if not cleaned:
        return ""
    if len(cleaned) == 1:
        return cleaned[0]
    if len(cleaned) == 2:
        return f"{cleaned[0]} and {cleaned[1]}"
    return f"{', '.join(cleaned[:-1])}, and {cleaned[-1]}"


def _ensure_period(text: str) -> str:
    s = text.strip()
    if not s:
        return ""
    return s if s.endswith((".", "!", "?")) else f"{s}."


def generate_explanation(
    breaks: list[CareerBreakResponse],
    fmt: ExplanationFormat,
    length: ExplanationLength,
    tone: ExplanationTone,
    target_role: str = "",
) -> GeneratedExplanationResponse:
    """Build structured wording strictly from supplied career-break records."""
    ordered = sorted(breaks, key=lambda b: b.startDate)
    if not ordered:
        return GeneratedExplanationResponse(
            contextSentence="",
            activitiesSentence="",
            readinessSentence="",
            transitionSentence="",
            fullText="",
        )

    if len(ordered) == 1:
        b = ordered[0]
        rng = _format_range(b)
        reason = _reason_phrase(b)
        if fmt == "resume_gap":
            ctx = _ensure_period(f"{rng} — {reason}")
            if length == "detailed" and b.description.strip():
                ctx = f"{ctx} {_ensure_period(b.description)}"
        else:
            opener_map = {
                "simple": f"From {rng}, I took time away from work for {reason}.",
                "warm": f"Between {rng}, I stepped back for a period for {reason}.",
                "confident": f"During {rng}, I took a planned pause for {reason}.",
                "professional": f"From {rng}, I took a career break for {reason}.",
            }
            ctx = opener_map[tone]
            if length == "detailed" and b.description.strip():
                ctx = f"{ctx} {_ensure_period(b.description)}"
    else:
        summaries = [f"{_format_range(b)}: {_reason_phrase(b)}" for b in ordered]
        if fmt == "resume_gap":
            ctx = _ensure_period(f"Separate career breaks — {'; '.join(summaries)}")
        else:
            ctx = f"My career timeline reflects {len(ordered)} separate breaks: {_join_natural(summaries)}."

    # Never invent activities that were not provided
    unique_activities: list[str] = []
    for b in ordered:
        for act in b.activitiesAndSkills:
            clean = act.strip()
            if clean and clean not in unique_activities:
                unique_activities.append(clean)

    if unique_activities:
        act_list = _join_natural(unique_activities)
        act_map = {
            "simple": f"During that time, I spent time on {act_list}.",
            "warm": f"Along the way, I stayed engaged through {act_list}.",
            "confident": f"I used this period constructively to focus on {act_list}.",
            "professional": f"During this period, I engaged in {act_list}.",
        }
        activities = act_map[tone]
    else:
        activities = ""

    role_clause = f" in {target_role.strip()}" if target_role.strip() else ""
    if fmt == "resume_gap" and length == "concise":
        readiness = ""
    elif unique_activities:
        readiness = f"This time helped me stay current and prepared{role_clause}."
    elif length == "detailed" or fmt == "interview_spoken":
        readiness = f"With that period addressed, I am ready to devote my focus to my next role{role_clause}."
    else:
        readiness = ""

    has_ongoing = any(b.isOngoing for b in ordered)
    if fmt == "resume_gap":
        transition = _ensure_period(
            f"Currently preparing to return to work{role_clause}"
            if has_ongoing
            else f"Ready to return to full-time work{role_clause}"
        )
    else:
        transition = (
            f"I am actively preparing to return to a role{role_clause} where I can contribute reliably."
            if has_ongoing
            else f"I am now focused on returning to work{role_clause} and contributing consistently to a team."
        )

    full = " ".join(part.strip() for part in [ctx, activities, readiness, transition] if part.strip())
    return GeneratedExplanationResponse(
        contextSentence=ctx,
        activitiesSentence=activities,
        readinessSentence=readiness,
        transitionSentence=transition,
        fullText=full,
    )


def evaluate_practice_answer(draft: str, target_role: str = "") -> PracticeFeedbackResponse:
    """Provide neutral writing feedback without judging the reason for a break."""
    cleaned = draft.strip()
    words = cleaned.split() if cleaned else []
    word_count = len(words)
    est_seconds = round((word_count / 140) * 60) if word_count else 0
    lower = cleaned.lower()

    points: list[FeedbackPoint] = []
    if word_count == 0:
        points.append(
            FeedbackPoint(
                dimension="Clarity",
                status="suggestion",
                message="Write a short starting draft in your own words to see feedback.",
            )
        )
    else:
        sentences = [s for s in cleaned.replace("!", ".").replace("?", ".").split(".") if s.strip()]
        avg = word_count / max(len(sentences), 1)
        points.append(
            FeedbackPoint(
                dimension="Clarity",
                status="suggestion" if avg > 32 else "strong",
                message=(
                    "Consider splitting longer sentences for smoother spoken delivery."
                    if avg > 32
                    else "Your sentence length reads cleanly and is easy to follow aloud."
                ),
            )
        )

    forward_cues = ("ready", "return", "focus", "next", "role", "team", "contribute")
    has_forward = any(c in lower for c in forward_cues) or (
        bool(target_role.strip()) and target_role.strip().lower() in lower
    )
    points.append(
        FeedbackPoint(
            dimension="Relevance",
            status="strong" if has_forward and word_count > 0 else "suggestion",
            message=(
                "Your draft connects back toward your next step at work."
                if has_forward and word_count > 0
                else "Add a brief closing line explaining why you are ready for your next role."
            ),
        )
    )

    overshare = next(
        (c for c in ("diagnosis", "medication", "lawsuit", "therapist", "debt") if c in lower),
        None,
    )
    defensive = next(
        (c for c in ("sorry", "apologize", "looks bad", "unfortunately", "forgive") if c in lower),
        None,
    )
    if overshare:
        honesty_status, honesty_msg = (
            "suggestion",
            f'You do not need to share private details like "{overshare}" unless you want to.',
        )
    elif defensive:
        honesty_status, honesty_msg = (
            "suggestion",
            f'Notice the phrase "{defensive}". You can stay honest without apologizing for your timeline.',
        )
    elif word_count > 0:
        honesty_status, honesty_msg = (
            "strong",
            "Your wording stays matter-of-fact and protects your personal privacy.",
        )
    else:
        honesty_status, honesty_msg = (
            "suggestion",
            "Share only details that are true and comfortable to say aloud.",
        )
    points.append(FeedbackPoint(dimension="Honesty", status=honesty_status, message=honesty_msg))

    if word_count == 0:
        conc_status, conc_msg = "suggestion", "Aim for roughly 30–110 words (~15–45 seconds spoken)."
    elif word_count > 130:
        conc_status, conc_msg = "suggestion", f"At {word_count} words (~{est_seconds}s), trimming detail can sharpen focus."
    elif word_count < 15:
        conc_status, conc_msg = "suggestion", "Very brief — consider adding one more sentence if helpful."
    else:
        conc_status, conc_msg = "strong", f"Good length at {word_count} words (~{est_seconds}s spoken)."
    points.append(FeedbackPoint(dimension="Conciseness", status=conc_status, message=conc_msg))

    strong = sum(1 for p in points if p.status == "strong")
    summary = (
        "Start drafting when you are ready — we only review writing clarity, never your reason for a break."
        if word_count == 0
        else "Clear, concise, and balanced."
        if strong == 4
        else "Helpful draft in progress. Review the suggestions below to refine clarity."
    )
    return PracticeFeedbackResponse(
        points=points,
        wordCount=word_count,
        estimatedSeconds=est_seconds,
        summary=summary,
    )
