import { expect, test } from "@playwright/test";

import { adminLogin, uniquePhone } from "./helpers";

test.describe("home physiotherapy — interim call-back flow (no payment)", () => {
  test("landing → PIN code → condition → call-back request → visible in admin leads", async ({ page }) => {
    const name = `E2E Caregiver ${Date.now()}`;

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("from").first()).toBeVisible();
    await page.getByRole("link", { name: /Book Home Physiotherapy/ }).first().click();

    // The service step is skipped because the link already chose home physiotherapy.
    await expect(page.getByRole("heading", { name: "Where should we visit?" })).toBeVisible();
    await page.getByLabel("PIN code").fill("999991"); // DEVELOPMENT fixture PIN code
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByText("Good news — we visit this area.")).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();

    await expect(page.getByRole("heading", { name: "What are you looking for help with?" })).toBeVisible();
    await page.getByLabel(/Condition or reason/).selectOption({ label: "Knee pain" });
    await page.getByRole("button", { name: "Continue" }).click();

    // No payment path for home visits until CORE confirms the price matrix.
    await expect(page.getByRole("heading", { name: "Request a call-back" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Pay/ })).toHaveCount(0);
    await page.getByRole("radio", { name: "A family member" }).check();
    await page.getByLabel(/Your name/).fill(name);
    await page.getByLabel("Mobile number").fill(uniquePhone());
    await page.getByLabel("Preferred time of day").selectOption("MORNING");
    await page.getByRole("checkbox", { name: /I agree to CORE processing/ }).check();
    await page.getByRole("checkbox", { name: /patient's permission/ }).check();
    await page.getByRole("button", { name: "Request a call-back" }).click();
    await expect(page.getByRole("heading", { name: "Request received" })).toBeVisible();

    await adminLogin(page);
    await page.goto("/admin/leads");
    const lead = page.getByRole("listitem").filter({ hasText: name });
    await expect(lead).toBeVisible();
    await expect(lead).toContainText("HOME REQUEST");
    await expect(lead).toContainText("Knee pain");
  });

  test("an unserved PIN code offers a call-back instead of continuing", async ({ page }) => {
    await page.goto("/book?service=home");
    await page.getByLabel("PIN code").fill("560001");
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByText("We don't visit this PIN code yet.", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "Request a call-back" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue" })).toHaveCount(0);
  });

  test("an invalid PIN code shows an inline error", async ({ page }) => {
    await page.goto("/book?service=home");
    await page.getByLabel("PIN code").fill("12");
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByText("Enter a valid 6-digit PIN code.")).toBeVisible();
  });
});
