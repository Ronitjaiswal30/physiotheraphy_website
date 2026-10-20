import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { adminLogin } from "./helpers";

/** WCAG 2.2 A/AA automated checks (manual screen-reader passes remain a separate step — BUILD_ROADMAP Step 17). */
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/**
 * Scans the FINAL rendered state: reduced motion disables scroll-driven reveals, and we
 * wait out UI transitions — otherwise axe measures mid-fade opacity, not real contrast.
 */
test.use({ reducedMotion: "reduce" });

async function scan(page: Page, label: string) {
  await page.waitForTimeout(500);
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.nodes[0]?.target.join(" ")}`);
  expect(summary, `${label}:\n${summary.join("\n")}`).toEqual([]);
}

const PAGES = [
  "/",
  "/conditions",
  "/conditions/knee-pain",
  "/rehabilitation/neurological",
  "/services/home-physiotherapy",
  "/services/online-consultation",
  "/pricing",
  "/about",
  "/contact",
  "/faq",
  "/privacy",
];

test.describe("accessibility (axe, WCAG 2.2 AA)", () => {
  test("public pages have no detectable violations", async ({ page }) => {
    for (const path of PAGES) {
      await page.goto(path);
      await scan(page, path);
    }
  });

  test("condition finder in its interactive states", async ({ page }) => {
    await page.goto("/");
    const finder = page.locator("#condition-finder");
    await finder.getByRole("radio", { name: "Knee" }).check({ force: true });
    await finder.getByRole("button", { name: /Osteoarthritis/ }).click();
    await scan(page, "finder: region + condition selected");
    await finder.getByRole("tab", { name: "Breathing" }).click();
    await scan(page, "finder: breathing lens");
  });

  test("booking flow steps", async ({ page }) => {
    await page.goto("/book");
    await scan(page, "book: service");
    await page.goto("/book?service=home");
    await scan(page, "book: location");
    await page.getByLabel("PIN code").fill("560001");
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByRole("button", { name: "Request a call-back" })).toBeVisible();
    await scan(page, "book: unserved call-back form");
  });

  test("admin pages", async ({ page }) => {
    await adminLogin(page);
    for (const path of ["/admin", "/admin/bookings", "/admin/leads", "/admin/payments", "/admin/physiotherapists", "/admin/availability", "/admin/offers", "/admin/audit"]) {
      await page.goto(path);
      await scan(page, path);
    }
  });
});
