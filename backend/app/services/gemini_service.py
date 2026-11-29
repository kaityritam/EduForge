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