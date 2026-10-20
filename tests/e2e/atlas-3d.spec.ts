import { expect, test, type Page } from "@playwright/test";

/**
 * 3D Body Atlas gate (BUILD_ROADMAP Step 9): 3D is progressive enhancement — every
 * failure mode silently keeps the 2D finder, and the 3D code never ships in the initial JS.
 */
const THREE_MARKER = "WebGLRenderer";

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

async function finderStillWorks(page: Page) {
  const finder = page.locator("#condition-finder");
  await finder.getByRole("radio", { name: "Knee" }).check({ force: true });
  await expect(finder.getByRole("heading", { name: "Rehabilitation related to the knee" })).toBeVisible();
}

test.describe("3D body atlas", () => {
  test("the initial JavaScript for / contains no 3D code", async ({ request }) => {
    const html = await (await request.get("/")).text();
    const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]);
    expect(scripts.length).toBeGreaterThan(0);
    for (const src of scripts) expect(await (await request.get(src)).text(), src).not.toContain(THREE_MARKER);
  });

  test("capable desktops load the 3D view (or fall back), and the finder keeps working", async ({ page, isMobile }) => {
    test.skip(isMobile, "Desktop full tier.");
    const errors = trackErrors(page);
    await page.goto("/");
    await page.locator("#condition-finder").scrollIntoViewIfNeeded();
    const gate = page.locator('[data-atlas-tier="full"]');
    // Headless GPUs may be too slow for the 30 fps guard — falling back is the correct outcome then.
    await expect(gate).toHaveAttribute("data-atlas-phase", /ready|failed/, { timeout: 15_000 });
    await finderStillWorks(page);
    expect(errors).toEqual([]);
  });

  test("without WebGL there is no 3D, no button and no error", async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      // @ts-expect-error — narrowing the overloads is irrelevant for this stub
      HTMLCanvasElement.prototype.getContext = function (type: string, ...rest: unknown[]) {
        return type.startsWith("webgl") ? null : original.call(this, type, ...rest);
      };
    });
    const errors = trackErrors(page);
    await page.goto("/");
    await expect(page.locator('[data-atlas-tier="none"]')).toHaveCount(1);
    await expect(page.getByRole("button", { name: /View in 3D/ })).toHaveCount(0);
    await finderStillWorks(page);
    expect(errors).toEqual([]);
  });

  test("a failed 3D download stays on 2D and disables 3D for the session", async ({ page, isMobile }) => {
    test.skip(isMobile, "Desktop full tier.");
    await page.route("**/_next/static/chunks/*.js", async (route) => {
      const response = await route.fetch();
      if ((await response.text()).includes(THREE_MARKER)) return route.abort("failed");
      return route.fulfill({ response });
    });
    const errors = trackErrors(page);
    await page.goto("/");
    await page.locator("#condition-finder").scrollIntoViewIfNeeded();
    const gate = page.locator('[data-atlas-tier="full"]');
    await expect(gate).toHaveAttribute("data-atlas-phase", "failed", { timeout: 15_000 });
    await expect(gate.locator("[data-atlas]").locator("..")).toHaveCSS("opacity", "1"); // the 2D map is shown again
    expect(await page.evaluate(() => sessionStorage.getItem("core-atlas-3d-failed"))).toBe("1");
    await finderStillWorks(page);
    await page.reload();
    await expect(page.locator('[data-atlas-tier="none"]')).toHaveCount(1);
    expect(errors.filter((e) => !/Loading chunk|ChunkLoadError|Failed to fetch/i.test(e))).toEqual([]);
  });

  test("Save-Data makes 3D opt-in", async ({ page, isMobile }) => {
    test.skip(isMobile, "Phones are opt-in anyway.");
    await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true, effectiveType: "4g" } }));
    await page.goto("/");
    await expect(page.locator('[data-atlas-tier="optin"]')).toHaveCount(1);
    await expect(page.getByRole("button", { name: /View in 3D/ })).toBeVisible();
  });

  test("on phones, the 3D sheet opens on request and stays in sync with the finder", async ({ page, isMobile }) => {
    test.skip(!isMobile, "Mobile opt-in tier.");
    await page.goto("/");
    const open = page.getByRole("button", { name: /View in 3D/ });
    await open.click();
    const sheet = page.getByRole("dialog", { name: "3D body view" });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole("button", { name: "Close 3D view" })).toBeFocused();
    await sheet.getByRole("button", { name: "Knee" }).click();
    await expect(sheet.getByRole("button", { name: "Knee" })).toHaveAttribute("aria-pressed", "true");
    await expect(sheet.getByText("Selected: Knee")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(open).toBeFocused();
    await expect(page.locator("#condition-finder").getByRole("radio", { name: "Knee" })).toBeChecked();
  });
});
