import { expect, test, type Page } from "@playwright/test";

import { adminLogin, uniquePhone } from "./helpers";

const paymentsConfigured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

/** Walks dates forward until the development fixtures offer an online slot, then picks the first one. */
async function chooseFirstAvailableSlot(page: Page) {
  const dates = page.getByRole("group", { name: "Date" }).getByRole("radio");
  const count = await dates.count();
  for (let i = 0; i < count; i++) {
    await dates.nth(i).check({ force: true });
    const slots = page.locator('input[name="slot"]');
    const empty = page.getByText("No times are available on this date.");
    await expect(slots.first().or(empty)).toBeVisible();
    if ((await slots.count()) > 0) {
      await slots.first().check({ force: true });
      return;
    }
  }
  throw new Error("No development slots available in the next 14 days — run db:seed:dev.");
}

async function bookToReview(page: Page, name: string) {
  await page.goto("/");
  await page.getByRole("link", { name: /Talk to a Physiotherapist Online/ }).first().click();
  await expect(page.getByRole("heading", { name: "What are you looking for help with?" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click(); // condition optional for online

  await expect(page.getByRole("heading", { name: "When suits you?" })).toBeVisible();
  await chooseFirstAvailableSlot(page);
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page.getByRole("heading", { name: "Your details" })).toBeVisible();
  await page.getByLabel(/Your name/).fill(name);
  await page.getByLabel("Mobile number").fill(uniquePhone());
  await page.getByRole("checkbox", { name: /I agree to CORE processing/ }).check();
  await page.getByRole("button", { name: "Continue to review" }).click();
  await expect(page.getByRole("heading", { name: "Review and pay" })).toBeVisible();
}

test.describe("online consultation", () => {
  test("landing → slot → details → review shows the server-quoted ₹250 and a held slot", async ({ page }) => {
    const name = `E2E Online ${Date.now()}`;
    await bookToReview(page, name);

    const summary = page.locator("dl").first();
    await expect(summary).toContainText("₹250");
    await expect(summary).toContainText(/CORE-[A-Z0-9]{4}-[A-Z0-9]{2}/);
    await expect(page.getByText(/Your slot is held until/)).toBeVisible();

    // Staff can see the RESERVED booking.
    await adminLogin(page);
    await page.goto("/admin/bookings");
    const row = page.getByRole("row").filter({ hasText: name });
    await expect(row).toContainText("RESERVED");
    await expect(row).toContainText("₹250");
  });

  test("refreshing the review step keeps the same booking (no duplicate)", async ({ page }) => {
    const name = `E2E Refresh ${Date.now()}`;
    await bookToReview(page, name);
    const ref = await page.locator("dd.font-mono").first().innerText();
    await page.reload();
    await expect(page.getByRole("heading", { name: "Review and pay" })).toBeVisible();
    await expect(page.locator("dd.font-mono").first()).toHaveText(ref);
    await adminLogin(page);
    await page.goto("/admin/bookings");
    await expect(page.getByRole("row").filter({ hasText: name })).toHaveCount(1);
  });

  test("without Razorpay TEST keys, payment cannot start", async ({ page }) => {
    test.skip(paymentsConfigured, "Razorpay TEST keys are configured — covered by the real-payment test instead.");
    await bookToReview(page, `E2E NoKeys ${Date.now()}`);
    await expect(page.getByText("Payments are not configured in this environment")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Pay/ })).toBeDisabled();
  });

  test("with Razorpay TEST keys, Pay opens Razorpay Checkout for the server-created order", async ({ page }) => {
    test.skip(!paymentsConfigured, "Requires Razorpay TEST keys (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET).");
    await bookToReview(page, `E2E Checkout ${Date.now()}`);
    const orderResponse = page.waitForResponse((r) => /\/api\/bookings\/CORE-[^/]+\/order$/.test(r.url()));
    await page.getByRole("button", { name: /^Pay/ }).click();
    const order = await (await orderResponse).json();
    expect(order).toMatchObject({ amountPaise: 25_000, currency: "INR" });
    expect(order.razorpayOrderId).toMatch(/^order_/);
    await expect(page.locator("iframe.razorpay-checkout-frame")).toBeVisible({ timeout: 20_000 });
    // Completing a payment inside Razorpay's iframe is done manually and recorded in
    // docs/TRANSACTIONAL_VERIFICATION.md (Razorpay's test UI is third-party and changes).
  });
});
