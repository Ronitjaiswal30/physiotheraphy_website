/**
 * Server instrumentation: validates the environment at boot (fail fast) and
 * starts Sentry when SENTRY_DSN is configured. PII is scrubbed before sending.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { parseServerEnv } = await import("./lib/config/env-schema");
    parseServerEnv(process.env);
  }
  if (process.env.SENTRY_DSN) {
    const Sentry = await import("@sentry/nextjs");
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.APP_ENV ?? "development",
      tracesSampleRate: 0,
      beforeSend(event) {
        // Never send request bodies or user data (names, phones, notes, addresses).
        if (event.request) {
          delete event.request.data;
          delete event.request.cookies;
          delete event.request.headers;
        }
        delete event.user;
        return event;
      },
    });
  }
}

export async function onRequestError(...args: Parameters<typeof import("@sentry/nextjs").captureRequestError>) {
  if (!process.env.SENTRY_DSN) return;
  const Sentry = await import("@sentry/nextjs");
  Sentry.captureRequestError(...args);
}
