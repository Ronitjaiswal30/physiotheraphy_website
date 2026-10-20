import { expect, test } from "@playwright/test";

const PUBLIC_PAGES = [
  "/",
  "/conditions",
  "/conditions/knee-pain",
  "/rehabilitation/orthopedic",
  "/rehabilitation/neurological",
  "/rehabilitation/cardiopulmonary",
  "/services/home-physiotherapy",
  "/services/online-consultation",
  "/pricing",
  "/about",
  "/contact",
  "/faq",
  "/privacy",
  "/terms",
  "/cancellation-refund",
  "/medical-disclaimer",
];

test.describe("public website", () => {
  test("every public page renders one H1, a main landmark and no horizontal overflow", async ({ page }) => {
    for (const path of PUBLIC_PAGES) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      await expect(page.locator("h1"), path).toHaveCount(1);
      await expect(page.locator("main#main"), path).toHaveCount(1);
      // Compare with the emulated viewport: a mobile page that overflows zooms out, which also widens innerWidth.
      const overflow = (await page.evaluate(() => document.documentElement.scrollWidth)) - page.viewportSize()!.width;
      expect(overflow, `${path} horizontal overflow`).toBeLessThanOrEqual(0);
    }
  });

  test("the hero states who, what and what next, with prices from the pricing source", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Rehabilitation that comes to you");
    await expect(page.getByRole("link", { name: "Book Consultation" }).first()).toHaveAttribute("href", "/book");
    await expect(page.getByRole("link", { name: "Explore Rehabilitation" })).toHaveAttribute("href", "#rehabilitation");
    await expect(page.locator("#hero-title ~ dl")).toContainText("₹250");
    await expect(page.locator("#hero-title ~ dl")).toContainText("from ₹749");
  });

  test("inactive offers are never shown", async ({ page }) => {
    await page.goto("/pricing");
    await expect(page.getByText("There are no packages or offers available to book at the moment.")).toBeVisible();
    await expect(page.getByText(/10 paid|20 paid|Senior Citizen/i)).toHaveCount(0);
  });

  test("the condition finder works by keyboard and links to booking with the condition", async ({ page }) => {
    await page.goto("/");
    const finder = page.locator("#condition-finder");
    // Lens tabs: arrow keys move between them.
    await finder.getByRole("tab", { name: "Body" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(finder.getByRole("tab", { name: "Movement & Balance" })).toHaveAttribute("aria-selected", "true");
    await expect(finder.getByRole("tabpanel")).toContainText("Stroke rehabilitation");
    await page.keyboard.press("ArrowLeft");
    // Body areas: a native radio group.
    await finder.getByRole("radio", { name: "Lower back" }).check({ force: true });
    await finder.getByRole("button", { name: /Lower back pain/ }).click();
    await expect(finder.getByRole("link", { name: /Book home physiotherapy/ })).toHaveAttribute("href", "/book?service=home&condition=lower-back-pain");
    // No diagnosis language.
    await expect(finder).not.toContainText(/you have/i);
  });

  test("draft and unreviewed pages are noindex; the sitemap lists only indexable pages", async ({ page, request }) => {
    for (const path of ["/privacy", "/terms", "/cancellation-refund", "/medical-disclaimer", "/conditions/knee-pain"]) {
      await page.goto(path);
      await expect(page.locator('meta[name="robots"]'), path).toHaveAttribute("content", /noindex/);
    }
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/services/home-physiotherapy");
    expect(sitemap).not.toContain("/privacy");
    expect(sitemap).not.toContain("/conditions/knee-pain");
    expect(sitemap).not.toContain("/admin");
  });

  test("FAQ answers come from confirmed data and include structured data", async ({ page }) => {
    await page.goto("/faq");
    await page.getByText("How much does an online consultation cost?").click();
    await expect(page.getByText("An online consultation costs ₹250.")).toBeVisible();
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(ld.some((t) => t.includes('"FAQPage"') && t.includes("₹250"))).toBe(true);
  });
});

test.describe("mobile navigation", () => {
  test("the menu is a focus-trapped dialog that closes with Escape and restores focus", async ({ page, isMobile }) => {
    test.skip(!isMobile, "Mobile menu is hidden on desktop.");
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "Open menu" });
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: /menu/ });
    await expect(dialog).toBeVisible();
    // Initial focus: the first focusable element in the dialog (WAI-ARIA dialog pattern) — the Close button.
    await expect(dialog.getByRole("button", { name: "Close menu" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("link", { name: "Conditions" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("the persistent action bar offers booking", async ({ page, isMobile }) => {
    test.skip(!isMobile, "Action bar is mobile-only.");
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "Quick actions" }).getByRole("link", { name: "Book Consultation" })).toBeVisible();
  });

  test("the footer reduce-motion switch stops CSS motion and is remembered", async ({ page }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Reduce motion" });
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
    const animated = await page.evaluate(() => [...document.querySelectorAll(".breathe, .study-rise")].some((el) => getComputedStyle(el).animationName !== "none"));
    expect(animated).toBe(false);

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
    await page.getByRole("button", { name: "Reduce motion" }).click();
    await expect(page.locator("html")).not.toHaveAttribute("data-motion", "reduce");
  });

  test("with the OS reduced-motion setting, the switch defers to the device", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", baseURL });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByText("Motion is reduced by your device setting.")).toBeVisible();
    await context.close();
  });

  test("structured data parses and every page has a share image", async ({ page, request }) => {
    for (const path of PUBLIC_PAGES) {
      await page.goto(path);
      const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
      for (const b of blocks) expect(() => JSON.parse(b), path).not.toThrow();
      const image = await page.locator('meta[property="og:image"]').first().getAttribute("content");
      expect(image, `${path} og:image`).toBeTruthy();
    }
    await page.goto("/");
    const types = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((b) => JSON.parse(b)["@type"]);
    expect(types).toEqual(expect.arrayContaining(["Physiotherapy", "WebSite"]));
    const image = await page.locator('meta[property="og:image"]').first().getAttribute("content");
    const response = await request.get(new URL(image!).pathname);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
  });
});

