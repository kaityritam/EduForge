import os
import time
from pathlib import Path
from typing import List
from pydantic import BaseModel, Field
from google import genai
from google.genai import types, errors
from dotenv import load_dotenv

# Resolve backend/.env reliably
BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(dotenv_path=BASE_DIR / ".env")

api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    raise ValueError(f"GEMINI_API_KEY not found. Checked: {BASE_DIR / '.env'}")

# Initialize client globally with a 20-second (20,000 ms) timeout
client = genai.Client(
    api_key=api_key,
    http_options=types.HttpOptions(timeout=20_000),
)

FALLBACK_MODELS = [
    "gemini-3.8-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash-lite",
]


# --- Pydantic Schemas for Guaranteed Structured JSON ---

class DayPlan(BaseModel):
    day_number: int
    week_number: int
    topic: str
    subtopics: List[str] = Field(description="2 to 4 specific subtopics")
    practice_problems: List[str] = Field(description="2 to 3 coding or practice problems")
    estimated_minutes: int = Field(
        description="Minutes the learner should spend on this day's topic, "
                    "must equal the scheduled minutes for that day",
        ge=10,
    )


class RoadmapResponse(BaseModel):
    days: List[DayPlan]


class QuizQuestion(BaseModel):
    question: str
    options: List[str] = Field(description="Exactly 4 options")
    correct_index: int = Field(description="0-based index (0 to 3) of the correct option")
    explanation: str = Field(description="1-sentence explanation of why this option is correct")


class QuizResponse(BaseModel):
    questions: List[QuizQuestion]


# --- Core Helper with Retry & Fallback ---

def _generate_structured(prompt: str, schema: type[BaseModel]) -> dict:
    last_error = None

    for model_name in FALLBACK_MODELS:
        for attempt in range(2):
            try:
                print(f"[Gemini] Calling {model_name} (attempt {attempt + 1})...", flush=True)
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        response_schema=schema,
                        temperature=0.4,
                    ),
                )
                return response.parsed.model_dump()

            except errors.ServerError as e:
                last_error = e
                print(f"[Gemini] {model_name} ServerError {e.code}: {e.message}", flush=True)
                if e.code == 503 and attempt == 0:
                    time.sleep(1.5)
                    continue
                break
            except errors.ClientError as e:
                if e.code == 429:
                    last_error = e
                    print(f"[Gemini] {model_name} Rate limited (429), switching model...", flush=True)
                    break
                raise
            except Exception as e:
                last_error = e
                print(f"[Gemini] {model_name} timed out or failed: {e}", flush=True)
                break

    raise RuntimeError(f"All Gemini models failed. Last error: {last_error}")


# --- Service Functions ---

def generate_roadmap(
    subject: str,
    language: str,
    pace: str,
    hours_per_day: int,
    days_per_week: int,
    total_days: int,
) -> dict:
    """Returns dict with 'days': [{day_number, week_number, topic, subtopics, practice_problems}]"""

    prompt = f"""You are an expert curriculum designer. Generate a detailed day-by-day learning roadmap.

Parameters:
- Subject: {subject}
- Teaching Language: {language}
- Learner Pace: {pace} (slow = more revision + easier problems, advanced = skip basics + harder problems)
- Hours per day: {hours_per_day}
- Days per week: {days_per_week}
- Total days: {total_days}

Rules:
- Generate exactly {total_days} days (day_number 1 through {total_days}).
- Each day must have 1 focused topic, 2-4 subtopics, and 2-3 practice problems.
- Progression must be logical (prerequisites first).
- week_number = ceil(day_number / {days_per_week}).
- For slow learners, include dedicated revision days; for advanced, include challenge topics.
"""
    return _generate_structured(prompt, RoadmapResponse)


def generate_quiz(topic: str, subtopics: list, difficulty: str = "medium") -> dict:
    """Returns dict with 'questions': [{question, options: [4], correct_index, explanation}]"""

    prompt = f"""Generate 5 multiple-choice questions to test understanding of:
Topic: {topic}
Subtopics: {', '.join(subtopics)}
Difficulty: {difficulty}

Rules:
- Exactly 5 questions.
- 4 options per question, exactly one correct.
- correct_index must be 0, 1, 2, or 3.
- Include a concise 1-sentence explanation.
- Questions must be directly answerable from the subtopics listed.
"""
    return _generate_structured(prompt, QuizResponse)



def generate_custom_roadmap(
    goal_prompt: str,
    duration_weeks: int,
    weekly_schedule: list[dict],
    prior_knowledge: str = "",
    teaching_language: str = "English",
) -> dict:
    """
    Returns dict with:
      - 'days': [{day_number, week_number, topic, subtopics, practice_problems, estimated_minutes}]
      - 'inferred_level': 'beginner' | 'intermediate' | 'advanced'
    weekly_schedule: [{"day_name": "Monday", "minutes": 120}, ...]
    """

    # Build the explicit calendar of study days.
    # Convert full day names to weekday() indices: Monday=0 ... Sunday=6.
    day_name_to_idx = {
        "monday": 0, "tuesday": 1, "wednesday": 2, "thursday": 3,
        "friday": 4, "saturday": 5, "sunday": 6,
    }
    schedule_by_idx = {}
    for entry in weekly_schedule:
        idx = day_name_to_idx.get(entry["day_name"].strip().lower())
        if idx is not None:
            schedule_by_idx[idx] = int(entry["minutes"])

    if not schedule_by_idx:
        raise ValueError("weekly_schedule has no valid day names")

    total_days = duration_weeks * len(schedule_by_idx)
    total_minutes = sum(schedule_by_idx.values()) * duration_weeks

    # Build a human-readable schedule listing so Gemini knows each day's minutes.
    schedule_lines = []
    day_counter = 1
    for week in range(1, duration_weeks + 1):
        for idx in sorted(schedule_by_idx.keys()):
            day_name = list(day_name_to_idx.keys())[idx].capitalize()
            minutes = schedule_by_idx[idx]
            schedule_lines.append(
                f"Day {day_counter} (Week {week}, {day_name}): {minutes} minutes"
            )
            day_counter += 1

    schedule_block = "\n".join(schedule_lines)

    prior_block = (
        f"Prior knowledge supplied by the learner:\n{prior_knowledge.strip()}\n"
        if prior_knowledge and prior_knowledge.strip()
        else "Prior knowledge: none stated. Assume a complete beginner.\n"
    )

    prompt = f"""You are an expert curriculum designer building a personalized day-by-day learning roadmap.

Learner's goal:
{goal_prompt.strip()}

Teaching language: {teaching_language}
Total study days: {total_days}
Total study hours across the plan: {round(total_minutes / 60, 1)}

{prior_block}

The learner's exact study calendar (each day's available minutes is fixed — do not change them):
{schedule_block}

Rules:
1. First, infer the learner's level from the prior knowledge above. Output it as `inferred_level`:
   "beginner" if they know nothing relevant, "intermediate" if they know some overlapping basics,
   "advanced" if they already know most fundamentals.
2. Skip or briefly recap topics the learner already knows. Do not waste days re-teaching them.
3. Generate EXACTLY {total_days} days (day_number 1 through {total_days}), in the order listed above.
4. For each day, set `estimated_minutes` to that day's exact scheduled minutes from the calendar above.
5. Scale the day's topic depth to its available minutes:
   - A 20–30 minute day → one small concept, a quick review, or a short practice.
   - A 60–90 minute day → a normal lesson with subtopics and practice.
   - A 120+ minute day → a deeper topic, more subtopics, a larger project or challenge.
6. `week_number` must match the week shown in the calendar line for that day.
7. Progression must be logical: prerequisites before dependent topics.
8. `subtopics` must contain 2–4 concrete items. `practice_problems` must contain 2–3 concrete tasks.
9. Do not include any days outside the calendar. Do not skip days. Do not renumber.

Return strictly the JSON matching the provided schema.
"""

    # Extend the schema with inferred_level so Gemini returns both in one call.
    class CustomRoadmapResponse(BaseModel):
        inferred_level: str = Field(description="'beginner', 'intermediate', or 'advanced'")
        days: List[DayPlan]

    return _generate_structured(prompt, CustomRoadmapResponse)