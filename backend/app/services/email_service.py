import asyncio
import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from app.config import settings

logger = logging.getLogger(__name__)


async def send_password_reset_email(email: str, token: str) -> bool:
    """Send a password reset email. Falls back to logging if SMTP is not configured.

    Uses asyncio.to_thread to avoid blocking the event loop with SMTP operations.
    """
    reset_url = f"{settings.FRONTEND_URL}/reset-password?token={token}"

    if not settings.SMTP_HOST:
        # Log the reset URL for development (without the token in production logs)
        logger.info(f"SMTP not configured. Password reset requested for {email}")
        logger.debug(f"Reset URL: {reset_url}")
        return True

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = "Reset Your MeetingMind Password"
        msg["From"] = settings.SMTP_FROM
        msg["To"] = email

        html = f"""
        <div style="max-width: 480px; margin: 0 auto; font-family: sans-serif; color: #333;">
            <h2>Reset Your Password</h2>
            <p>You requested a password reset for your MeetingMind account.</p>
            <p><a href="{reset_url}" style="display: inline-block; padding: 12px 24px; background-color: #7c3aed; color: white; text-decoration: none; border-radius: 8px; font-weight: bold;">Reset Password</a></p>
            <p style="color: #888; font-size: 12px;">This link expires in 1 hour. If you didn't request this, ignore this email.</p>
        </div>
        """
        msg.attach(MIMEText(html, "html"))

        # Run SMTP in a thread to avoid blocking the event loop
        await asyncio.to_thread(_send_smtp, msg)

        logger.info(f"Password reset email sent to {email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send password reset email to {email}: {e}")
        # Still return True to prevent email enumeration
        return True


def _send_smtp(msg: MIMEMultipart) -> None:
    """Synchronous SMTP sending, designed to be called via asyncio.to_thread."""
    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
        server.starttls()
        if settings.SMTP_USER and settings.SMTP_PASSWORD:
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        server.send_message(msg)
