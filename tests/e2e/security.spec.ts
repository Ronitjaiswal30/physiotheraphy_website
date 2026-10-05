import { expect, test } from "@playwright/test";

import { adminLogin } from "./helpers";

test.describe("admin security", () => {
  test("unauthenticated admin requests are sent to sign-in", async ({ page }) => {
    for (const path of ["/admin", "/admin/bookings", "/admin/leads", "/admin/payments", "/admin/physiotherapists"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin\/login$/);
      await expect(page.getByRole("heading", { name: "CORE staff sign-in" })).toBeVisible();
    }
  });

  test("a forged session cookie is rejected", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "core_admin_dev", value: "eyJzdWIiOiJ4IiwiZXhwIjo5OTk5OTk5OTk5OTk5fQ.forged", url: `${baseURL}/admin` }]);
    await page.goto("/admin/bookings");
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("a wrong password is refused", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("Development admin password").fill("wrong-password-123");
    await page.getByRole("button", { name: "Sign in (development)" }).click();
    await expect(page.getByText("Incorrect password.")).toBeVisible();
  });

  test("a valid staff session reaches every admin page, and admin is noindex", async ({ page }) => {
    await adminLogin(page);
    for (const [path, heading] of [
      ["/admin/bookings", "Bookings"],
      ["/admin/leads", "Call-back requests"],
      ["/admin/payments", "Payments"],
      ["/admin/physiotherapists", "Physiotherapists"],
    ] as const) {
      const response = await page.goto(path);
      expect(response?.headers()["x-robots-tag"]).toContain("noindex");
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    }
  });
});
