"""
EmailService — sends booking confirmation and cancellation emails.

Uses Python's built-in smtplib so no extra dependencies are needed.
Runs in a thread pool (asyncio.to_thread) to avoid blocking the event loop.

Configure via environment variables:
  SMTP_HOST        — SMTP server hostname  (default: sandbox.smtp.mailtrap.io)
  SMTP_PORT        — SMTP port             (default: 587)
  SMTP_USERNAME    — SMTP login username
  SMTP_PASSWORD    — SMTP login password
  EMAIL_FROM       — Sender address        (default: noreply@tickethub.com)
  EMAIL_ENABLED    — Set to "false" to disable all sending (default: true)
"""
import asyncio
import logging
import smtplib
from datetime import datetime
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.utils import formataddr, make_msgid

from app.core.config import get_settings

logger = logging.getLogger(__name__)


def _format_dt(dt: datetime) -> str:
    return dt.strftime("%A, %d %B %Y at %I:%M %p UTC") if dt else "—"


def _build_confirmation_email(
    to_email: str,
    username: str,
    event_name: str,
    event_venue: str,
    event_datetime: datetime,
    tickets: int,
    total_price: float,
    booking_id: str,
) -> MIMEMultipart:
    settings = get_settings()
    msg = MIMEMultipart("alternative")
    msg["Subject"] = f"Booking Confirmed — {event_name}"
    msg["Message-ID"] = make_msgid(domain="tickethub.com")
    msg["From"] = formataddr(("TicketHub", settings.email_from))
    msg["Reply-To"] = settings.email_from
    msg["To"] = to_email

    plain = f"""
Hi {username},

Your booking is confirmed! 🎉

Event:    {event_name}
Venue:    {event_venue}
Date:     {_format_dt(event_datetime)}
Tickets:  {tickets}
Total:    ₹{total_price:.0f}

Booking ID: {booking_id}

Enjoy the event!
— TicketHub Team
"""

    html = f"""
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
</head>
<body style="margin:0;padding:0;background:#f5f3ff;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f3ff;padding:40px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(109,40,217,0.10);">

        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#7c3aed,#4f46e5);padding:36px 40px;text-align:center;">
            <div style="font-size:48px;margin-bottom:8px;">🎟️</div>
            <h1 style="color:#ffffff;margin:0;font-size:26px;font-weight:800;letter-spacing:-0.5px;">Booking Confirmed!</h1>
            <p style="color:#c4b5fd;margin:8px 0 0;font-size:15px;">Get ready for an amazing experience</p>
          </td>
        </tr>

        <!-- Greeting -->
        <tr>
          <td style="padding:32px 40px 0;">
            <p style="margin:0;font-size:16px;color:#374151;">Hey <strong>{username}</strong> 👋</p>
            <p style="margin:12px 0 0;font-size:15px;color:#6b7280;line-height:1.6;">
              Your tickets are confirmed and ready. Here's your booking summary:
            </p>
          </td>
        </tr>

        <!-- Event card -->
        <tr>
          <td style="padding:24px 40px;">
            <table width="100%" cellpadding="0" cellspacing="0"
                   style="background:#f5f3ff;border-radius:12px;border:1px solid #ede9fe;overflow:hidden;">
              <tr>
                <td style="background:linear-gradient(135deg,#7c3aed,#4f46e5);padding:16px 20px;">
                  <p style="margin:0;color:#ffffff;font-size:20px;font-weight:800;">{event_name}</p>
                </td>
              </tr>
              <tr>
                <td style="padding:20px;">
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="padding:6px 0;font-size:14px;color:#6b7280;width:40%;">📍 Venue</td>
                      <td style="padding:6px 0;font-size:14px;color:#111827;font-weight:600;">{event_venue}</td>
                    </tr>
                    <tr>
                      <td style="padding:6px 0;font-size:14px;color:#6b7280;">📅 Date &amp; Time</td>
                      <td style="padding:6px 0;font-size:14px;color:#111827;font-weight:600;">{_format_dt(event_datetime)}</td>
                    </tr>
                    <tr>
                      <td style="padding:6px 0;font-size:14px;color:#6b7280;">🎟️ Tickets</td>
                      <td style="padding:6px 0;font-size:14px;color:#111827;font-weight:600;">{tickets}</td>
                    </tr>
                    <tr>
                      <td style="padding:6px 0;font-size:14px;color:#6b7280;border-top:1px solid #ede9fe;">💰 Total Paid</td>
                      <td style="padding:6px 0;font-size:18px;color:#7c3aed;font-weight:800;border-top:1px solid #ede9fe;">₹{total_price:.0f}</td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Booking ID -->
        <tr>
          <td style="padding:0 40px 24px;">
            <p style="margin:0;font-size:12px;color:#9ca3af;">
              Booking ID: <code style="background:#f3f4f6;padding:2px 6px;border-radius:4px;font-size:12px;">{booking_id}</code>
            </p>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f9fafb;border-top:1px solid #f3f4f6;padding:24px 40px;text-align:center;">
            <p style="margin:0;font-size:13px;color:#9ca3af;">
              Questions? Reply to this email.<br/>
              <strong style="color:#7c3aed;">TicketHub</strong> — Book your next experience
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>
"""

    msg.attach(MIMEText(plain, "plain"))
    msg.attach(MIMEText(html, "html"))
    return msg


def _build_cancellation_email(
    to_email: str,
    username: str,
    event_name: str,
    event_venue: str,
    event_datetime: datetime,
    tickets: int,
    total_price: float,
    booking_id: str,
) -> MIMEMultipart:
    settings = get_settings()
    msg = MIMEMultipart("alternative")
    msg["Subject"] = f"Booking Cancelled — {event_name}"
    msg["Message-ID"] = make_msgid(domain="tickethub.com")
    msg["From"] = formataddr(("TicketHub", settings.email_from))
    msg["Reply-To"] = settings.email_from
    msg["To"] = to_email

    plain = f"""
Hi {username},

Your booking has been cancelled.

Event:    {event_name}
Venue:    {event_venue}
Date:     {_format_dt(event_datetime)}
Tickets:  {tickets}
Refund:   ₹{total_price:.0f}

Booking ID: {booking_id}

We hope to see you at a future event!
— TicketHub Team
"""

    html = f"""
<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;padding:40px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
        <tr>
          <td style="background:linear-gradient(135deg,#ef4444,#dc2626);padding:36px 40px;text-align:center;">
            <div style="font-size:48px;margin-bottom:8px;">❌</div>
            <h1 style="color:#ffffff;margin:0;font-size:24px;font-weight:800;">Booking Cancelled</h1>
            <p style="color:#fca5a5;margin:8px 0 0;font-size:15px;">Your cancellation has been processed</p>
          </td>
        </tr>
        <tr>
          <td style="padding:32px 40px 0;">
            <p style="margin:0;font-size:15px;color:#374151;">Hi <strong>{username}</strong>,</p>
            <p style="margin:12px 0 0;font-size:15px;color:#6b7280;line-height:1.6;">
              Your booking for <strong>{event_name}</strong> has been cancelled. A refund of
              <strong style="color:#374151;">₹{total_price:.0f}</strong> will be processed within 5–7 business days.
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:24px 40px 32px;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#fef2f2;border-radius:12px;border:1px solid #fecaca;padding:16px;">
              <tr><td style="padding:4px 0;font-size:13px;color:#6b7280;">Event</td><td style="font-size:13px;color:#111827;font-weight:600;">{event_name}</td></tr>
              <tr><td style="padding:4px 0;font-size:13px;color:#6b7280;">Venue</td><td style="font-size:13px;color:#111827;">{event_venue}</td></tr>
              <tr><td style="padding:4px 0;font-size:13px;color:#6b7280;">Tickets</td><td style="font-size:13px;color:#111827;">{tickets}</td></tr>
              <tr><td style="padding:4px 0;font-size:13px;color:#6b7280;">Refund Amount</td><td style="font-size:15px;color:#dc2626;font-weight:700;">₹{total_price:.0f}</td></tr>
            </table>
            <p style="margin:16px 0 0;font-size:12px;color:#9ca3af;">Booking ID: {booking_id}</p>
          </td>
        </tr>
        <tr>
          <td style="background:#f9fafb;border-top:1px solid #f3f4f6;padding:20px 40px;text-align:center;">
            <p style="margin:0;font-size:13px;color:#9ca3af;"><strong style="color:#7c3aed;">TicketHub</strong> — We hope to see you soon!</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>
"""

    msg.attach(MIMEText(plain, "plain"))
    msg.attach(MIMEText(html, "html"))
    return msg


def _send_sync(msg: MIMEMultipart, to_email: str) -> None:
    """Blocking SMTP send — called in a thread pool so it doesn't block asyncio.

    Gmail frequently rejects bursts of rapid SMTP logins with a transient
    auth error, so we retry a few times with backoff before giving up.
    """
    import time
    import traceback

    settings = get_settings()
    logger.info(
        "DEBUG: smtp_username=%s, smtp_password_len=%d, email_enabled=%s",
        repr(settings.smtp_username),
        len(settings.smtp_password) if settings.smtp_password else 0,
        settings.email_enabled,
    )
    if not settings.email_enabled:
        logger.info("Email disabled — skipping send to %s", to_email)
        return
    if not settings.smtp_username or not settings.smtp_password:
        logger.warning("SMTP credentials not set — skipping email to %s", to_email)
        return

    attempts = 3
    for attempt in range(1, attempts + 1):
        try:
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
                server.ehlo()
                server.starttls()
                server.login(settings.smtp_username, settings.smtp_password)
                server.sendmail(settings.email_from, to_email, msg.as_string())
            logger.info("Email sent to %s: %s", to_email, msg["Subject"])
            return
        except Exception as exc:
            logger.error(
                "Email attempt %d/%d FAILED for %s: %s\n%s",
                attempt, attempts, to_email, exc, traceback.format_exc(),
            )
            if attempt < attempts:
                time.sleep(5)  # back off before retrying Gmail login
    # Never let email failure break the booking flow
    logger.error("Giving up sending email to %s after %d attempts", to_email, attempts)


class EmailService:
    async def send_booking_confirmation(
        self,
        to_email: str,
        username: str,
        event_name: str,
        event_venue: str,
        event_datetime: datetime,
        tickets: int,
        total_price: float,
        booking_id: str,
    ) -> None:
        msg = _build_confirmation_email(
            to_email, username, event_name, event_venue,
            event_datetime, tickets, total_price, booking_id,
        )
        await asyncio.to_thread(_send_sync, msg, to_email)

    async def send_cancellation_confirmation(
        self,
        to_email: str,
        username: str,
        event_name: str,
        event_venue: str,
        event_datetime: datetime,
        tickets: int,
        total_price: float,
        booking_id: str,
    ) -> None:
        msg = _build_cancellation_email(
            to_email, username, event_name, event_venue,
            event_datetime, tickets, total_price, booking_id,
        )
        await asyncio.to_thread(_send_sync, msg, to_email)

    # ------------------------------------------------------------------
    # Synchronous wrappers for FastAPI BackgroundTasks
    # BackgroundTasks runs callables in a thread pool — these call the
    # blocking _send_sync directly without needing asyncio.
    # ------------------------------------------------------------------

    def send_booking_confirmation_sync(
        self,
        to_email: str,
        username: str,
        event_name: str,
        event_venue: str,
        event_datetime: datetime,
        tickets: int,
        total_price: float,
        booking_id: str,
    ) -> None:
        msg = _build_confirmation_email(
            to_email, username, event_name, event_venue,
            event_datetime, tickets, total_price, booking_id,
        )
        _send_sync(msg, to_email)

    def send_cancellation_confirmation_sync(
        self,
        to_email: str,
        username: str,
        event_name: str,
        event_venue: str,
        event_datetime: datetime,
        tickets: int,
        total_price: float,
        booking_id: str,
    ) -> None:
        msg = _build_cancellation_email(
            to_email, username, event_name, event_venue,
            event_datetime, tickets, total_price, booking_id,
        )
        _send_sync(msg, to_email)
