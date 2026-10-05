import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ConfirmationStatus } from "@/components/booking/ConfirmationStatus";
import { Container } from "@/components/layout/Container";
import { Amount } from "@/components/pricing/Amount";
import { Alert } from "@/components/ui/Feedback";
import { SERVICES } from "@/content/services";
import { SITE } from "@/content/site";
import { authorizeBookingAccess } from "@/lib/booking/access";
import { formatIstDate, formatIstTime } from "@/lib/booking/time";
import { getDb } from "@/lib/db/client";
import { env } from "@/lib/env";
import { ApiError } from "@/lib/http";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your booking", robots: { index: false, follow: false } };

/** Delivery-method copy. UNCONFIGURED until CORE decides (BUSINESS_RULES P-1.1) — never a guessed channel. */
const ONLINE_DELIVERY_COPY: Record<string, string> = {
  UNCONFIGURED: "CORE will confirm with you how your online consultation will take place.",
};

export default async function BookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ ref: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { ref } = await params;
  const t = (await searchParams).t;
  const token = Array.isArray(t) ? t[0] : t;

  let booking;
  try {
    booking = await authorizeBookingAccess(await getDb(), env().BOOKING_TOKEN_PEPPER, ref, token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const confirmed = ["CONFIRMED", "ASSIGNED", "COMPLETED"].includes(booking.bookingStatus);
  const paid = booking.paymentStatus === "SUCCESS";

  return (
    <Container className="max-w-2xl py-10 md:py-16">
      <ConfirmationStatus bookingRef={booking.bookingRef} token={token as string} initialStatus={booking.bookingStatus} initialPaymentStatus={booking.paymentStatus} />

      <dl className="mt-6 grid gap-x-6 gap-y-3 rounded-lg border border-hairline bg-card p-5 sm:grid-cols-[auto_1fr]">
        <dt className="text-secondary">Booking ID</dt>
        <dd className="font-mono">{booking.bookingRef}</dd>
        <dt className="text-secondary">Service</dt>
        <dd>{SERVICES[booking.serviceType].name}</dd>
        <dt className="text-secondary">When</dt>
        <dd>
          {formatIstDate(booking.slotStartsAt)}, {formatIstTime(booking.slotStartsAt)} (India time)
        </dd>
        <dt className="text-secondary">{paid ? "Amount paid" : "Amount"}</dt>
        <dd>
          <Amount paise={booking.finalAmountPaise} />
        </dd>
      </dl>

      {confirmed && booking.serviceType === "ONLINE" && (
        <p className="mt-6">{ONLINE_DELIVERY_COPY[env().ONLINE_CONSULTATION_DELIVERY_METHOD]}</p>
      )}
      {/* Only claim an email when the email channel is actually configured (BOOKING_PAYMENT §15). */}
      {confirmed && booking.patientEmail && env().RESEND_API_KEY && env().EMAIL_FROM && (
        <p className="mt-2 text-secondary">A confirmation email is on its way to the address you gave.</p>
      )}

      <Alert tone="info" className="mt-8">
        Keep your booking ID handy if you contact {SITE.name}. This is not an emergency service — in a medical emergency call{" "}
        <strong>{SITE.emergencyNumber}</strong>.
      </Alert>
    </Container>
  );
}
