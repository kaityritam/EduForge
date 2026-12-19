from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, timedelta

from app.database import get_db
from app.models import User, EmailOTP
from app.schemas import (
    UserCreate,
    UserLogin,
    Token,
    GoogleAuth,
    VerifyOTPRequest,
    ResendOTPRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
)
from app.auth import verify_password, get_password_hash, create_access_token
from app.services.email_service import generate_otp, send_otp_email

router = APIRouter(prefix="/auth", tags=["Authentication"])

OTP_EXPIRE_MINUTES = 10


def _otp_expiry() -> datetime:
    return datetime.utcnow() + timedelta(minutes=OTP_EXPIRE_MINUTES)


def _create_and_send_otp(db: Session, email: str, purpose: str) -> None:
    """Invalidate old OTPs for (email, purpose), create a fresh one, and email it."""
    db.query(EmailOTP).filter(
        EmailOTP.email == email,
        EmailOTP.purpose == purpose,
        EmailOTP.is_used == False,
    ).update({"is_used": True})

    otp_code = generate_otp()
    otp_row = EmailOTP(
        email=email,
        otp_code=otp_code,
        purpose=purpose,
        expires_at=_otp_expiry(),
        is_used=False,
    )
    db.add(otp_row)
    db.commit()
    send_otp_email(email, otp_code, purpose)


def _get_valid_otp(db: Session, email: str, otp_code: str, purpose: str) -> EmailOTP | None:
    """Return the latest matching unused, non-expired OTP, or None."""
    now = datetime.utcnow()
    return (
        db.query(EmailOTP)
        .filter(
            EmailOTP.email == email,
            EmailOTP.otp_code == otp_code,
            EmailOTP.purpose == purpose,
            EmailOTP.is_used == False,
            EmailOTP.expires_at > now,
        )
        .order_by(EmailOTP.created_at.desc())
        .first()
    )


def _issue_token(user: User) -> dict:
    access_token = create_access_token(data={"sub": user.email, "user_id": user.id})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user,
    }


# ---------------------------------------------------------------------------
# Signup — creates unverified user, sends OTP, no JWT yet
# ---------------------------------------------------------------------------
@router.post("/signup")
def signup(user_data: UserCreate, db: Session = Depends(get_db)):
    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    existing_username = db.query(User).filter(User.username == user_data.username).first()
    if existing_username:
        raise HTTPException(status_code=400, detail="Username already taken")

    hashed_password = get_password_hash(user_data.password)
    new_user = User(
        email=user_data.email,
        username=user_data.username,
        full_name=user_data.full_name,
        hashed_password=hashed_password,
        is_google_user=False,
        is_verified=False,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    _create_and_send_otp(db, new_user.email, "signup")

    return {
        "message": "OTP sent to email",
        "requires_otp": True,
        "email": new_user.email,
    }


# ---------------------------------------------------------------------------
# Verify OTP — marks user verified and issues JWT
# ---------------------------------------------------------------------------
@router.post("/verify-otp", response_model=Token)
def verify_otp(payload: VerifyOTPRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user:
        raise HTTPException(status_code=400, detail="Invalid or expired OTP")

    otp_row = _get_valid_otp(db, payload.email, payload.otp_code, payload.purpose)
    if not otp_row:
        raise HTTPException(status_code=400, detail="Invalid or expired OTP")

    otp_row.is_used = True
    if payload.purpose == "signup":
        user.is_verified = True
    db.commit()
    db.refresh(user)

    return _issue_token(user)


# ---------------------------------------------------------------------------
# Resend OTP — invalidates old ones, sends a fresh code
# ---------------------------------------------------------------------------
@router.post("/resend-otp")
def resend_otp(payload: ResendOTPRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user:
        # Avoid email enumeration; behave as if sent.
        return {"message": "New OTP sent"}

    _create_and_send_otp(db, payload.email, payload.purpose)
    return {"message": "New OTP sent"}


# ---------------------------------------------------------------------------
# Login — verified users get JWT directly; unverified trigger OTP flow
# ---------------------------------------------------------------------------
@router.post("/login")
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == login_data.email).first()

    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not user.hashed_password or user.is_google_user:
        raise HTTPException(status_code=401, detail="Please use Google Sign-In")

    if not verify_password(login_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not user.is_verified:
        # Send a fresh signup OTP so the frontend can open the OTP modal.
        _create_and_send_otp(db, user.email, "signup")
        raise HTTPException(
            status_code=403,
            detail={
                "message": "Email not verified",
                "requires_otp": True,
                "email": user.email,
            },
        )

    return _issue_token(user)


# ---------------------------------------------------------------------------
# Forgot password — sends reset OTP
# ---------------------------------------------------------------------------
@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if user:
        _create_and_send_otp(db, user.email, "forgot_password")
    # Always return success to prevent email enumeration.
    return {"message": "If the email exists, a reset code has been sent"}


# ---------------------------------------------------------------------------
# Reset password — verifies OTP, updates hashed_password
# ---------------------------------------------------------------------------
@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user:
        raise HTTPException(status_code=400, detail="Invalid or expired OTP")

    otp_row = _get_valid_otp(db, payload.email, payload.otp_code, "forgot_password")
    if not otp_row:
        raise HTTPException(status_code=400, detail="Invalid or expired OTP")

    otp_row.is_used = True
    user.hashed_password = get_password_hash(payload.new_password)
    db.commit()

    return {"message": "Password reset successful"}