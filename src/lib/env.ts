import "server-only";

import { parseServerEnv, type ServerEnv } from "@/lib/config/env-schema";

let cached: ServerEnv | undefined;

/** Validated server environment. Throws (fail-closed) on invalid configuration. */
export function env(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}

/** Test hook: reset the memoised environment. */
export function resetEnvForTests(): void {
  cached = undefined;
}
