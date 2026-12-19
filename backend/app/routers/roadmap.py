from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
import json

from app.database import get_db
from app.models import User, Course, UserCourse, Roadmap, RoadmapDay, Video
from app.schemas import RoadmapResponse, CompleteDayRequest
from app.auth import get_current_user_id
from app.services.gemini_service import generate_roadmap as ai_generate_roadmap
from app.services.youtube_service import search_videos

from app.models import CourseCategory
from app.schemas import CustomRoadmapRequest
from app.services.gemini_service import generate_custom_roadmap

router = APIRouter(prefix="/roadmap", tags=["Roadmap"])


def get_current_user(
    user_id: int = Depends(get_current_user_id),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


class GenerateRequest(BaseModel):
    course_id: Optional[int] = None
    user_course_id: Optional[int] = None
    hours_per_day: int = 2
    days_per_week: int = 5
    total_days: int = 16


def _get_or_fetch_videos(db: Session, topic: str, course_name: str, lang_code: str) -> list[dict]:
    """Check DB cache first before spending 100 YouTube API quota units."""
    cached = db.query(Video).filter(
        Video.topic == topic,
        Video.language == lang_code
    ).all()

    if cached:
        return [
            {
                "youtube_id": v.youtube_id,
                "title": v.title,
                "channel": v.channel,
                "thumbnail_url": v.thumbnail_url,
                "duration_seconds": v.duration_seconds or 0,
                "language": v.language,
            }
            for v in cached
        ]

    # Cache miss -> call YouTube API once for this topic
    return search_videos(f"{topic} {course_name}", language=lang_code, max_results=2)


@router.post("/generate", response_model=RoadmapResponse)
def generate_roadmap(
    request: GenerateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Support lookup by either user_course_id (old frontend) or course_id (new frontend)
    query = db.query(UserCourse).filter(UserCourse.user_id == user.id)
    if request.user_course_id:
        query = query.filter(UserCourse.id == request.user_course_id)
    elif request.course_id:
        query = query.filter(UserCourse.course_id == request.course_id)
    else:
        raise HTTPException(status_code=400, detail="Provide course_id or user_course_id")

    enrollment = query.first()
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found. Enroll in the course first.")

    # Return existing active roadmap if already generated
    existing = db.query(Roadmap).filter(
        Roadmap.user_course_id == enrollment.id,
        Roadmap.status == "active"
    ).first()
    if existing:
        days = db.query(RoadmapDay).filter(
            RoadmapDay.roadmap_id == existing.id
        ).order_by(RoadmapDay.day_number).all()
        return RoadmapResponse(
            id=existing.id, user_id=existing.user_id,
            course_id=existing.course_id, total_days=existing.total_days,
            hours_per_day=existing.hours_per_day, days_per_week=existing.days_per_week,
            status=existing.status, created_at=existing.created_at, days=days
        )

    course = db.query(Course).filter(Course.id == enrollment.course_id).first()
    subject_name = course.name if course else "Data Structures and Algorithms"
    prog_lang = enrollment.programming_language or "C++"
    teach_lang = getattr(enrollment, "teaching_language", None) or "English"
    yt_lang_code = "hi" if teach_lang.lower() == "hindi" else "en"

    # 1. Generate curriculum via Gemini
    try:
        ai_plan = ai_generate_roadmap(
            subject=subject_name,
            language=f"{prog_lang} (explained in {teach_lang})",
            pace=enrollment.pace or "medium",
            hours_per_day=request.hours_per_day,
            days_per_week=request.days_per_week,
            total_days=request.total_days,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI roadmap generation failed: {e}")

    # 2. Save Roadmap row
    new_roadmap = Roadmap(
        user_id=user.id,
        course_id=enrollment.course_id,
        user_course_id=enrollment.id,
        total_days=len(ai_plan["days"]),
        hours_per_day=request.hours_per_day,
        days_per_week=request.days_per_week,
        status="active",
    )
    db.add(new_roadmap)
    db.flush()

    # 3. Save RoadmapDays & attach YouTube videos (with DB caching)
    for d in ai_plan["days"]:
        vids = _get_or_fetch_videos(db, d["topic"], subject_name, yt_lang_code)
        primary_vid = vids[0] if vids else None

        day = RoadmapDay(
            roadmap_id=new_roadmap.id,
            day_number=d["day_number"],
            week_number=d["week_number"],
            topic=d["topic"],
            subtopics=json.dumps(d["subtopics"]),
            video_title=primary_vid["title"] if primary_vid else d["topic"],
            video_youtube_id=primary_vid["youtube_id"] if primary_vid else None,
            video_duration_minutes=round(primary_vid["duration_seconds"] / 60) if primary_vid and primary_vid.get("duration_seconds") else 15,
            practice_problems=json.dumps(d["practice_problems"]),
            revision_topic=None if d["day_number"] <= 1 else "Previous Day",
            estimated_minutes=request.hours_per_day * 60,
            is_completed=False,
        )
        db.add(day)
        db.flush()

        for v in vids:
            db.add(Video(
                roadmap_day_id=day.id,
                topic=d["topic"],
                youtube_id=v["youtube_id"],
                title=v["title"],
                channel=v["channel"],
                duration_seconds=v.get("duration_seconds", 0),
                thumbnail_url=v["thumbnail_url"],
                language=v.get("language", yt_lang_code),
            ))

    db.commit()

    days = db.query(RoadmapDay).filter(
        RoadmapDay.roadmap_id == new_roadmap.id
    ).order_by(RoadmapDay.day_number).all()

    return RoadmapResponse(
        id=new_roadmap.id, user_id=new_roadmap.user_id,
        course_id=new_roadmap.course_id, total_days=new_roadmap.total_days,
        hours_per_day=new_roadmap.hours_per_day, days_per_week=new_roadmap.days_per_week,
        status=new_roadmap.status, created_at=new_roadmap.created_at, days=days
    )

@router.post("/generate-custom", response_model=RoadmapResponse)
def generate_custom_roadmap_endpoint(
    request: CustomRoadmapRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # ---- 1. Call Gemini first; if AI fails, don't create orphan Course rows ----
    try:
        ai_plan = generate_custom_roadmap(
            goal_prompt=request.goal_prompt,
            duration_weeks=request.duration_weeks,
            weekly_schedule=[d.model_dump() for d in request.weekly_schedule],
            prior_knowledge=request.prior_knowledge or "",
            teaching_language=request.teaching_language,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI roadmap generation failed: {e}")

    days_plan = ai_plan["days"]
    inferred_level = ai_plan.get("inferred_level", "beginner")

    if not days_plan:
        raise HTTPException(status_code=500, detail="AI returned an empty roadmap")

    # ---- 2. Find or create the "Custom AI Path" category ----
    category = db.query(CourseCategory).filter(
        CourseCategory.name == "Custom AI Path"
    ).first()
    if not category:
        category = CourseCategory(
            name="Custom AI Path",
            icon="auto_awesome",
            description="Personalized roadmaps generated from a learner's own goal prompt.",
        )
        db.add(category)
        db.flush()

    # ---- 3. Create a Course row representing the user's custom goal ----
    total_days = len(days_plan)
    total_minutes = sum(d.get("estimated_minutes", 60) for d in days_plan)

    course = Course(
        category_id=category.id,
        name=request.goal_prompt[:200],
        description=(
            f"Custom AI-generated course. "
            f"Level: {inferred_level}. "
            f"Duration: {request.duration_weeks} week(s). "
            f"Teaching language: {request.teaching_language}."
        ),
        difficulty=inferred_level.capitalize(),
        duration_hours=max(1, round(total_minutes / 60)),
        is_active=True,
    )
    db.add(course)
    db.flush()

    # ---- 4. Create a UserCourse enrollment row ----
    enrollment = UserCourse(
        user_id=user.id,
        course_id=course.id,
        pace="medium",
        programming_language=None,
        teaching_language=request.teaching_language,
        is_active=True,
    )
    db.add(enrollment)
    db.flush()

    # ---- 5. Create the Roadmap row ----
    avg_minutes_per_day = max(
        1, round(total_minutes / total_days) if total_days else 60
    )
    days_per_week = len(request.weekly_schedule)

    new_roadmap = Roadmap(
        user_id=user.id,
        course_id=course.id,
        user_course_id=enrollment.id,
        total_days=total_days,
        hours_per_day=max(1, round(avg_minutes_per_day / 60)),
        days_per_week=days_per_week,
        status="active",
        custom_prompt=request.goal_prompt,
        prior_knowledge=request.prior_knowledge or "",
        weekly_schedule_json=json.dumps([d.model_dump() for d in request.weekly_schedule]),
        inferred_level=inferred_level,
    )
    db.add(new_roadmap)
    db.flush()

    # ---- 6. Create RoadmapDay rows with YouTube videos (cached) ----
    yt_lang_code = "hi" if request.teaching_language.lower() == "hindi" else "en"
    course_name_for_search = request.goal_prompt[:120]

    for d in days_plan:
        vids = _get_or_fetch_videos(db, d["topic"], course_name_for_search, yt_lang_code)
        primary_vid = vids[0] if vids else None

        day = RoadmapDay(
            roadmap_id=new_roadmap.id,
            day_number=d["day_number"],
            week_number=d["week_number"],
            topic=d["topic"],
            subtopics=json.dumps(d["subtopics"]),
            video_title=primary_vid["title"] if primary_vid else d["topic"],
            video_youtube_id=primary_vid["youtube_id"] if primary_vid else None,
            video_duration_minutes=(
                round(primary_vid["duration_seconds"] / 60)
                if primary_vid and primary_vid.get("duration_seconds")
                else 15
            ),
            practice_problems=json.dumps(d["practice_problems"]),
            revision_topic=None if d["day_number"] <= 1 else "Previous Day",
            estimated_minutes=d.get("estimated_minutes", avg_minutes_per_day),
            is_completed=False,
        )
        db.add(day)
        db.flush()

        for v in vids:
            db.add(Video(
                roadmap_day_id=day.id,
                topic=d["topic"],
                youtube_id=v["youtube_id"],
                title=v["title"],
                channel=v["channel"],
                duration_seconds=v.get("duration_seconds", 0),
                thumbnail_url=v["thumbnail_url"],
                language=v.get("language", yt_lang_code),
            ))

    db.commit()

    # ---- 7. Return the created roadmap with its days ----
    days_rows = db.query(RoadmapDay).filter(
        RoadmapDay.roadmap_id == new_roadmap.id
    ).order_by(RoadmapDay.day_number).all()

    return RoadmapResponse(
        id=new_roadmap.id,
        user_id=new_roadmap.user_id,
        course_id=new_roadmap.course_id,
        total_days=new_roadmap.total_days,
        hours_per_day=new_roadmap.hours_per_day,
        days_per_week=new_roadmap.days_per_week,
        status=new_roadmap.status,
        created_at=new_roadmap.created_at,
        days=days_rows,
        custom_prompt=new_roadmap.custom_prompt,
        prior_knowledge=new_roadmap.prior_knowledge,
        weekly_schedule_json=new_roadmap.weekly_schedule_json,
        inferred_level=new_roadmap.inferred_level,
    )


@router.get("/my", response_model=List[RoadmapResponse])
def get_my_roadmaps(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    roadmaps = db.query(Roadmap).filter(
        Roadmap.user_id == user.id,
        Roadmap.status == "active"
    ).all()

    result = []
    for roadmap in roadmaps:
        days = db.query(RoadmapDay).filter(
            RoadmapDay.roadmap_id == roadmap.id
        ).order_by(RoadmapDay.day_number).all()
        result.append(RoadmapResponse(
            id=roadmap.id, user_id=roadmap.user_id,
            course_id=roadmap.course_id, total_days=roadmap.total_days,
            hours_per_day=roadmap.hours_per_day, days_per_week=roadmap.days_per_week,
            status=roadmap.status, created_at=roadmap.created_at, days=days
        ))
    return result


@router.post("/complete-day")
def complete_day(
    request: CompleteDayRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    day = db.query(RoadmapDay).filter(RoadmapDay.id == request.day_id).first()
    if not day:
        raise HTTPException(status_code=404, detail="Day not found")

    roadmap = db.query(Roadmap).filter(
        Roadmap.id == day.roadmap_id,
        Roadmap.user_id == user.id
    ).first()

    if not roadmap:
        raise HTTPException(status_code=403, detail="Not authorized")

    day.is_completed = request.is_completed
    db.commit()
    return {"success": True, "message": "Day updated"}


@router.get("/{roadmap_id}/progress")
def get_progress(
    roadmap_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    roadmap = db.query(Roadmap).filter(
        Roadmap.id == roadmap_id,
        Roadmap.user_id == user.id
    ).first()

    if not roadmap:
        raise HTTPException(status_code=404, detail="Roadmap not found")

    total = db.query(RoadmapDay).filter(RoadmapDay.roadmap_id == roadmap_id).count()
    completed = db.query(RoadmapDay).filter(
        RoadmapDay.roadmap_id == roadmap_id,
        RoadmapDay.is_completed == True
    ).count()

    pct = (completed / total * 100) if total > 0 else 0

    return {
        "roadmap_id": roadmap_id,
        "total_days": total,
        "completed_days": completed,
        "progress_percentage": round(pct, 2),
        "status": roadmap.status
    }

@router.get("/{roadmap_id}/videos")
def get_roadmap_videos(
    roadmap_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    roadmap = db.query(Roadmap).filter(
        Roadmap.id == roadmap_id,
        Roadmap.user_id == user.id,
    ).first()
    if not roadmap:
        raise HTTPException(status_code=404, detail="Roadmap not found")

    days = db.query(RoadmapDay).filter(RoadmapDay.roadmap_id == roadmap_id).all()
    day_ids = [d.id for d in days]
    if not day_ids:
        return []

    vids = db.query(Video).filter(Video.roadmap_day_id.in_(day_ids)).all()
    return [
        {
            "day_id": v.roadmap_day_id,
            "youtube_id": v.youtube_id,
            "title": v.title,
            "channel": v.channel,
            "thumbnail_url": v.thumbnail_url,
            "duration_seconds": v.duration_seconds,
        }
        for v in vids
    ]