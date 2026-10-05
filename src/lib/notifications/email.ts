import "server-only";

import { eq } from "drizzle-orm";
import { Resend } from "resend";

import { SERVICES } from "@/content/services";
import { SITE } from "@/content/site";
import { formatIstDate, formatIstTime } from "@/lib/booking/time";
import type { Db } from "@/lib/db/core";
import { bookings } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { formatPaise } from "@/lib/pricing/format";

/**
 * Transactional email (v1 channel). When RESEND_API_KEY is not configured the
 * email is skipped and logged — the UI never claims a message was sent.
 * Emails never contain health notes (BOOKING_PAYMENT_ARCHITECTURE §1.4).
 */
async function send(to: string, subject: string, text: string): Promise<boolean> {
  const e = env();
  if (!e.RESEND_API_KEY || !e.EMAIL_FROM) {
    logger.warn("email.skipped", { reason: "RESEND_API_KEY/EMAIL_FROM not configured", subject });
    return false;
  }
  const { error } = await new Resend(e.RESEND_API_KEY).emails.send({ from: e.EMAIL_FROM, to, subject, text });
  if (error) {
    logger.error("email.failed", { subject, message: error.message });
    return false;
  }
  return true;
}

export async function sendBookingConfirmation(db: Db, bookingId: string): Promise<void> {
  const [b] = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
  if (!b) return;
  const service = SERVICES[b.serviceType].name;
  const when = `${formatIstDate(b.slotStartsAt)}, ${formatIstTime(b.slotStartsAt)}`;
  const amount = formatPaise(b.finalAmountPaise);

  if (b.patientEmail) {
    await send(
      b.patientEmail,
      `${SITE.name}: booking ${b.bookingRef} confirmed`,
      [
        `Hello ${b.patientName},`,
        "",
        `Your ${service} booking is confirmed.`,
        `Booking ID: ${b.bookingRef}`,
        `When: ${when} (India time)`,
        `Amount paid: ${amount}`,
        "",
        `This is not an emergency service. In a medical emergency call ${SITE.emergencyNumber}.`,
      ].join("\n"),
    );
  }
  const staff = env().STAFF_ALERT_EMAIL;
  if (staff) {
    await send(staff, `New confirmed booking ${b.bookingRef}`, `${service} · ${when} · ${amount}\nOpen the admin to assign a physiotherapist.`);
  }
}

export async function sendLeadAlert(kind: string): Promise<void> {
  const staff = env().STAFF_ALERT_EMAIL;
  if (staff) await send(staff, `New call-back request (${kind})`, "A new call-back request is waiting in /admin/leads.");
}
