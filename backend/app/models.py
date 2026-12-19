from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, ForeignKey
from sqlalchemy.sql import func
from .database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    is_verified = Column(Boolean, default=False)
    username = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String)
    hashed_password = Column(String, nullable=True)
    is_google_user = Column(Boolean, default=False)
    google_id = Column(String, unique=True, nullable=True)
    profile_picture = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class EmailOTP(Base):
    __tablename__ = "email_otps"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), index=True, nullable=False)
    otp_code = Column(String(6), nullable=False)
    purpose = Column(String(30), nullable=False)  # "signup" or "forgot_password"
    expires_at = Column(DateTime, nullable=False)
    is_used = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)




class CourseCategory(Base):
    __tablename__ = "course_categories"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True)
    icon = Column(String, nullable=True)
    description = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Course(Base):
    __tablename__ = "courses"
    
    id = Column(Integer, primary_key=True, index=True)
    category_id = Column(Integer, index=True)
    name = Column(String, index=True)
    description = Column(String)
    difficulty = Column(String)
    duration_hours = Column(Integer)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class UserCourse(Base):
    __tablename__ = "user_courses"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, index=True, nullable=False)
    course_id = Column(Integer, index=True, nullable=False)
    pace = Column(String, default="medium")  # slow, medium, advanced
    programming_language = Column(String, nullable=True)  # C++, Python, Java
    teaching_language = Column(String(50), default="English")  # English, Hindi, etc.
    enrolled_at = Column(DateTime(timezone=True), server_default=func.now())
    is_active = Column(Boolean, default=True)

class Roadmap(Base):
    __tablename__ = "roadmaps"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, index=True, nullable=False)
    course_id = Column(Integer, index=True, nullable=False)
    user_course_id = Column(Integer, index=True, nullable=False)
    total_days = Column(Integer, nullable=False)
    hours_per_day = Column(Integer, nullable=False)
    days_per_week = Column(Integer, nullable=False)
    start_date = Column(DateTime(timezone=True), server_default=func.now())
    status = Column(String, default="active")  # active, completed, paused
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # --- Custom AI Path fields (nullable; NULL for catalog-course roadmaps) ---
    custom_prompt = Column(Text, nullable=True)
    prior_knowledge = Column(Text, nullable=True)
    weekly_schedule_json = Column(Text, nullable=True)
    inferred_level = Column(String(30), nullable=True)

class RoadmapDay(Base):
    __tablename__ = "roadmap_days"
    
    id = Column(Integer, primary_key=True, index=True)
    roadmap_id = Column(Integer, index=True, nullable=False)
    day_number = Column(Integer, nullable=False)
    week_number = Column(Integer, nullable=False)
    topic = Column(String, nullable=False)
    subtopics = Column(String, nullable=True)  # JSON string
    video_title = Column(String, nullable=True)
    video_youtube_id = Column(String, nullable=True)
    video_duration_minutes = Column(Integer, nullable=True)
    practice_problems = Column(String, nullable=True)  # JSON string
    revision_topic = Column(String, nullable=True)
    estimated_minutes = Column(Integer, default=120)
    is_completed = Column(Boolean, default=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)


class Video(Base):
    __tablename__ = "videos"

    id = Column(Integer, primary_key=True, index=True)
    roadmap_day_id = Column(Integer, ForeignKey("roadmap_days.id"), nullable=True)
    topic = Column(String(200), index=True)
    youtube_id = Column(String(20), nullable=False)
    title = Column(String(300))
    channel = Column(String(200))
    duration_seconds = Column(Integer)
    thumbnail_url = Column(String(500))
    language = Column(String(50))
    created_at = Column(DateTime, default=datetime.utcnow)


class QuizAttempt(Base):
    __tablename__ = "quiz_attempts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    roadmap_day_id = Column(Integer, ForeignKey("roadmap_days.id"), nullable=False)
    topic = Column(String(200))
    questions_json = Column(Text)          # full quiz stored
    answers_json = Column(Text)            # user's answers
    score = Column(Integer)                # 0-100
    correct_count = Column(Integer)
    total_questions = Column(Integer)
    attempted_at = Column(DateTime, default=datetime.utcnow)


