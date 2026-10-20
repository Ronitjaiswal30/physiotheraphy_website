import { expect, test } from "@playwright/test";

import { adminLogin } from "./helpers";

test.describe("admin security", () => {
  test("unauthenticated admin requests are sent to sign-in", async ({ page }) => {
    for (const path of ["/admin", "/admin/bookings", "/admin/leads", "/admin/payments", "/admin/physiotherapists", "/admin/availability", "/admin/offers", "/admin/audit"]) {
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
      ["/admin/availability", "Availability"],
      ["/admin/offers", "Offers & pricing"],
      ["/admin/audit", "Audit log"],
    ] as const) {
      const response = await page.goto(path);
      expect(response?.headers()["x-robots-tag"]).toContain("noindex");
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      // Compare with the emulated viewport: a mobile page that overflows zooms out, which also widens innerWidth.
      const overflow = (await page.evaluate(() => document.documentElement.scrollWidth)) - page.viewportSize()!.width;
      expect(overflow, `${path} horizontal overflow`).toBeLessThanOrEqual(0);
    }
  });

  test("staff can add and remove a closed date, and the change is audit-logged", async ({ page }) => {
    await adminLogin(page);
    await page.goto("/admin/availability");
    const date = new Date(Date.now() + 40 * 86_400_000).toISOString().slice(0, 10);
    const reason = `E2E closure ${Date.now()}`; // projects share one database
    const form = page.locator("form", { has: page.getByRole("button", { name: "Add closed date" }) });
    await form.getByLabel("Date").fill(date);
    await form.getByLabel("Reason (staff only)").fill(reason);
    await form.getByRole("button", { name: "Add closed date" }).click();
    await expect(page.getByText("Blackout date added.")).toBeVisible();

    await page.goto(`/admin/audit?q=${encodeURIComponent(reason)}`);
    await expect(page.getByRole("cell", { name: new RegExp(reason) })).toBeVisible();

    await page.goto("/admin/availability");
    await page.getByRole("button", { name: `Remove closed date ${date}` }).click();
    await expect(page.getByText("Blackout date removed.")).toBeVisible();
  });
});
