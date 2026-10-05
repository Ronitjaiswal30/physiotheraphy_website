/**
 * Client instrumentation: Sentry only when NEXT_PUBLIC_SENTRY_DSN is set,
 * loaded lazily so it never weighs on the initial bundle.
 */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  void import("@sentry/nextjs").then((Sentry) =>
    Sentry.init({
      dsn,
      tracesSampleRate: 0,
      beforeSend(event) {
        delete event.user;
        if (event.request) delete event.request.data;
        return event;
      },
    }),
  );
}
