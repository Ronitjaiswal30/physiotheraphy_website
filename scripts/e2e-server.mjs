/**
 * E2E server: fresh PGlite database seeded with DEVELOPMENT fixtures, then
 * `next start` on the built app. Used by playwright.config.ts (webServer).
 * Requires a prior `next build`.
 */
import { spawn, spawnSync } from "node:child_process";
import { rmSync } from "node:fs";

const port = process.env.E2E_PORT ?? "3200";
rmSync(".data/e2e", { recursive: true, force: true });

const seed = spawnSync("npx", ["tsx", "--conditions=react-server", "scripts/db-seed-dev.mts"], { stdio: "inherit", shell: true, env: process.env });
if (seed.status !== 0) process.exit(seed.status ?? 1);

const server = spawn("npx", ["next", "start", "-p", port], { stdio: "inherit", shell: true, env: process.env });
const stop = () => server.kill();
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
server.on("exit", (code) => process.exit(code ?? 0));
