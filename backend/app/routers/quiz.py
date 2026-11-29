from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field
from typing import List
from datetime import datetime
import json

from app import models
from app.database import get_db
from app.auth import get_current_user_id
from app.services.gemini_service import generate_quiz

router = APIRouter(prefix="/quiz", tags=["Quiz"])


class AnswerItem(BaseModel):
    question_index: int = Field(ge=0)
    selected_index: int = Field(ge=0, le=3)


class SubmitRequest(BaseModel):
    attempt_id: int
    roadmap_day_id: int
    answers: List[AnswerItem]


@router.post("/generate/{roadmap_day_id}")
def generate(
    roadmap_day_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    day = db.query(models.RoadmapDay).filter(models.RoadmapDay.id == roadmap_day_id).first()
    if not day:
        raise HTTPException(status_code=404, detail="Roadmap day not found")

    # Verify the day belongs to a roadmap owned by this user
    roadmap = db.query(models.Roadmap).filter(
        models.Roadmap.id == day.roadmap_id,
        models.Roadmap.user_id == user_id,
    ).first()
    if not roadmap:
        raise HTTPException(status_code=403, detail="Not authorized for this roadmap day")

    subtopics = json.loads(day.subtopics) if day.subtopics else [day.topic]

    try:
        quiz = generate_quiz(day.topic, subtopics)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Quiz generation failed: {e}")

    # Strip correct_index & explanation before sending to frontend
    questions_for_user = [
        {"question": q["question"], "options": q["options"]}
        for q in quiz["questions"]
    ]

    # Store full quiz (with correct answers) in pending QuizAttempt row
    attempt = models.QuizAttempt(
        user_id=user_id,
        roadmap_day_id=roadmap_day_id,
        topic=day.topic,
        questions_json=json.dumps(quiz["questions"]),
        total_questions=len(quiz["questions"]),
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)

    return {"attempt_id": attempt.id, "topic": day.topic, "questions": questions_for_user}


@router.post("/submit")
def submit(
    body: SubmitRequest,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    attempt = db.query(models.QuizAttempt).filter(
        models.QuizAttempt.id == body.attempt_id,
        models.QuizAttempt.user_id == user_id,
        models.QuizAttempt.roadmap_day_id == body.roadmap_day_id,
        models.QuizAttempt.score.is_(None),
    ).first()

    if not attempt:
        raise HTTPException(status_code=404, detail="No pending quiz found. Generate one first.")

    questions = json.loads(attempt.questions_json)
    correct = 0
    details = []
    seen_indices = set()

    for ans in body.answers:
        if ans.question_index >= len(questions) or ans.question_index in seen_indices:
            raise HTTPException(status_code=400, detail=f"Invalid or duplicate question_index: {ans.question_index}")
        seen_indices.add(ans.question_index)

        q = questions[ans.question_index]
        if ans.selected_index >= len(q["options"]):
            raise HTTPException(status_code=400, detail=f"Invalid selected_index: {ans.selected_index}")

        is_correct = ans.selected_index == q["correct_index"]
        if is_correct:
            correct += 1

        details.append({
            "question": q["question"],
            "your_answer": q["options"][ans.selected_index],
            "correct_answer": q["options"][q["correct_index"]],
            "is_correct": is_correct,
            "explanation": q["explanation"],
        })

    total = len(questions)
    score = round((correct / total) * 100) if total > 0 else 0

    attempt.score = score
    attempt.correct_count = correct
    attempt.answers_json = json.dumps([a.model_dump() for a in body.answers])
    attempt.attempted_at = datetime.utcnow()

    # Auto-mark day completed if score >= 60%
    if score >= 60:
        day = db.query(models.RoadmapDay).filter(models.RoadmapDay.id == body.roadmap_day_id).first()
        if day and not day.is_completed:
            day.is_completed = True
            day.completed_at = datetime.utcnow()

    db.commit()

    return {
        "attempt_id": attempt.id,
        "score": score,
        "passed": score >= 60,
        "correct": correct,
        "total": total,
        "details": details,
    }


@router.get("/attempts/my")
def my_attempts(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    rows = db.query(models.QuizAttempt).filter(
        models.QuizAttempt.user_id == user_id,
        models.QuizAttempt.score.isnot(None),
    ).order_by(models.QuizAttempt.attempted_at.desc()).all()

    return [
        {
            "id": r.id,
            "roadmap_day_id": r.roadmap_day_id,
            "topic": r.topic,
            "score": r.score,
            "correct": r.correct_count,
            "total": r.total_questions,
            "attempted_at": r.attempted_at,
        }
        for r in rows
    ]