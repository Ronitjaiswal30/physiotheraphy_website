import { expect, type Page } from "@playwright/test";

import { E2E_ADMIN_PASSWORD } from "../../playwright.config";

/** Signs in through the real development-only login form (server action + signed cookie). */
export async function adminLogin(page: Page): Promise<void> {
  await page.goto("/admin/login");
  await page.getByLabel("Development admin password").fill(E2E_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Sign in (development)" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
}

/** A unique, valid Indian mobile number per test run. */
export function uniquePhone(): string {
  return `98${String(Date.now()).slice(-8)}`;
}
