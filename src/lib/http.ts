import { NextResponse } from "next/server";
import type { z } from "zod";

/**
 * API conventions:
 *   success → 2xx with a JSON body
 *   failure → { error: { code, message } } with an appropriate status
 * Error messages are patient-safe; internal details go to the logger only.
 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export function jsonError(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status, headers: { "Cache-Control": "no-store" } });
}

export function jsonOk<T>(body: T, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function parseJson<S extends z.ZodType>(request: Request, schema: S): Promise<z.infer<S>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ApiError(400, "INVALID_JSON", "The request body could not be read.");
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new ApiError(422, "VALIDATION_FAILED", result.error.issues[0]?.message ?? "Some details are invalid.");
  }
  return result.data;
}

/** Wraps a route handler: ApiError → JSON error; anything else → logged 500. */
export function handle<Args extends unknown[]>(fn: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (error) {
      if (error instanceof ApiError) return jsonError(error.status, error.code, error.message);
      const { logger } = await import("@/lib/logger");
      logger.error("api.unhandled", { message: (error as Error).message });
      return jsonError(500, "INTERNAL_ERROR", "Something went wrong. Please try again or contact CORE.");
    }
  };
}

export function clientIp(request: Request): string | null {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? request.headers.get("x-real-ip");
}
