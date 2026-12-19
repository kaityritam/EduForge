import os
import random
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from dotenv import load_dotenv
from pathlib import Path

load_dotenv(Path(__file__).resolve().parents[2] / ".env")

def generate_otp() -> str:
    return f"{random.randint(100000, 999999)}"

def send_otp_email(to_email: str, otp: str, purpose: str):
    # Demo mode: just log the OTP instead of sending
    if os.getenv("RENDER"):
        print(f"[DEMO MODE] OTP for {to_email} ({purpose}): {otp}", flush=True)
        return

    smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_user = os.getenv("SMTP_USER")
    smtp_pass = os.getenv("SMTP_PASS")

    if not smtp_user or not smtp_pass:
        raise RuntimeError("SMTP credentials not configured in .env")

    subject = (
        "EduForge - Verify Your Email"
        if purpose == "signup"
        else "EduForge - Password Reset OTP"
    )
    body = (
        f"Your 6-digit verification code for EduForge is: {otp}\n\n"
        f"This code expires in 10 minutes."
    )

    msg = MIMEMultipart()
    msg["From"] = smtp_user
    msg["To"] = to_email
    msg["Subject"] = subject
    msg.attach(MIMEText(body, "plain"))

    with smtplib.SMTP(smtp_host, smtp_port) as server:
        server.starttls()
        server.login(smtp_user, smtp_pass)
        server.send_message(msg)