const { test, expect } = require("@playwright/test");

async function selectVehicle(page) {
  await expect(page.locator("#make")).toBeEnabled();
  await page.locator("#make").selectOption("Toyota");
  await page.locator("#model").selectOption("Camry");
  await page.locator("#year").selectOption("2020");
  await page.locator("#engine .chip").first().click();
}

async function expectViewportFit(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

for (const width of [320, 375, 430, 700, 768, 1440]) {
  test(`vehicle, parts, preferences and bounded popovers at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("./");
    await expect(page).toHaveTitle(/Turbo-Search/);
    await expect(page.locator(".app-header .brand-mark")).toBeVisible();
    expect(await page.locator(".app-header .brand-mark").evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
    expect((await page.locator(".brand-mark").boundingBox()).width).toBeGreaterThanOrEqual(96);
    if (width <= 700) {
      for (const selector of [".row", ".category-grid", ".priority-options"]) {
        const container = await page.locator(selector).boundingBox();
        let previousBottom = container.y;
        for (const child of await page.locator(`${selector} > *`).all()) {
          const bounds = await child.boundingBox();
          expect(bounds.x).toBeCloseTo(container.x, 0);
          expect(bounds.width).toBeCloseTo(container.width, 0);
          expect(bounds.y).toBeGreaterThanOrEqual(previousBottom);
          previousBottom = bounds.y + bounds.height;
        }
      }
      const selections = await page.locator(".selection-panels").boundingBox();
      const results = await page.locator("#results").boundingBox();
      expect(results.y).toBeGreaterThanOrEqual(selections.y + selections.height);
    }
    await expect(page.locator(".category-card")).toHaveCount(15);
    await expect(page.locator(".category-card").first()).toBeDisabled();
    await expect(page.getByRole("radio").first()).toBeDisabled();
    await expectViewportFit(page);
    await selectVehicle(page);
    await page.locator("#trim").fill("XLE");
    await expect(page.locator("#results-vehicle")).toContainText("2020 Toyota Camry XLE");
    await expectViewportFit(page);
    for (const control of await page.locator("select, #trim, .chip, .category-card, .priority-option").all()) {
      expect((await control.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    for (const card of await page.locator(".category-card").all()) {
      await card.click();
      await expect(page.locator("#part-menu")).toBeVisible();
      const bounds = await page.locator("#part-menu").boundingBox();
      expect(bounds.x).toBeGreaterThanOrEqual(11);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width - 11);
      expect(bounds.y).toBeGreaterThanOrEqual(11);
      expect(bounds.y + bounds.height).toBeLessThanOrEqual(889);
      expect((await page.getByRole("menuitemradio").first().boundingBox()).height).toBeGreaterThanOrEqual(44);
      await page.keyboard.press("Escape");
      await expect(card).toBeFocused();
      await expect(card).toHaveAttribute("aria-expanded", "false");
    }
    const brakes = page.getByRole("button", { name: /Brakes Pads/ });
    await brakes.focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("menuitemradio", { name: "Brake pads", exact: true })).toBeFocused();
    await page.keyboard.press("End");
    await expect(page.getByRole("menuitemradio", { name: "Brake hardware kits" })).toBeFocused();
    await page.keyboard.press("Home");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.locator("#results-part")).toHaveText("Brakes / Brake rotors");
    await expect(page.getByRole("radio").first()).toBeEnabled();
    await page.getByRole("radio", { name: /Wallet-friendly/ }).check();
    await expect(page.locator("#results-priority")).toHaveText("Wallet-friendly");
    await expect(page.locator("#results-placeholder")).toContainText("Brake rotors");
    await expect(page.locator("#results-placeholder")).toContainText("Wallet-friendly priority");
    await expect(page.locator(".results-disclosure")).toContainText("not connected");
    await expectViewportFit(page);
    expect(await page.locator(".category-icon").evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);
    await page.locator("#year").selectOption("2019");
    await expect(page.locator("#results-vehicle")).toHaveText("No vehicle selected");
    await expect(page.getByRole("radio").first()).toBeDisabled();
    await expect(page.getByRole("radio", { name: /^All/ })).toBeChecked();
    expect(errors).toEqual([]);
  });
}

test("Results stacks below selections through tablet widths and returns to a desktop sidebar", async ({ page }) => {
  await page.goto("./");
  for (const width of [1440, 1201, 1200, 1100, 1024, 980, 901, 900, 768, 375, 320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const workspace = await page.locator(".workspace").boundingBox();
    const selections = await page.locator(".selection-panels").boundingBox();
    const results = await page.locator("#results").boundingBox();
    if (width <= 1200) {
      expect(results.y).toBeGreaterThanOrEqual(selections.y + selections.height);
      expect(results.x).toBeCloseTo(workspace.x, 0);
      expect(results.width).toBeCloseTo(workspace.width, 0);
      await expect(page.locator("#results")).toHaveCSS("position", "static");
    } else {
      expect(results.x).toBeGreaterThanOrEqual(selections.x + selections.width);
      await expect(page.locator("#results")).toHaveCSS("position", "sticky");
    }
    await expectViewportFit(page);
  }
});

test("phone touch selection, outside dismissal and rotated viewport", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:4173/Turbo-Search/");
  await selectVehicle(page);
  const engine = page.getByRole("button", { name: /^Engine Belts/ });
  await engine.tap();
  await page.getByRole("menuitemradio", { name: "Timing belts", exact: true }).tap();
  await expect(page.locator("#results-part")).toHaveText("Engine / Timing belts");
  await engine.tap();
  await page.setViewportSize({ width: 667, height: 320 });
  const bounds = await page.locator("#part-menu").boundingBox();
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(308);
  await page.touchscreen.tap(2, 2);
  await expect(page.locator("#part-menu")).not.toBeVisible();
  await expectViewportFit(page);
  await context.close();
});

test("missing engine details, electric powertrains and long manual trim remain usable", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 667 });
  await page.route("**/vehicle-catalog.json", route => route.fulfill({
    contentType: "application/json",
    body: JSON.stringify({
      makeCount: 1, modelCount: 1, minYear: 2020, maxYear: 2021, sourceUpdated: "2026-11-20",
      vehicles: { Example: { "A model with a long descriptive name": {
        2020: [["", "", "", "", "", "", "", ""]],
        2021: [["", "", "", "", "EV", "Electricity", "150 kW", ""]]
      } } }
    })
  }));
  await page.goto("./");
  await page.locator("#make").selectOption("Example");
  await page.locator("#model").selectOption("A model with a long descriptive name");
  await page.locator("#year").selectOption("2020");
  await expect(page.locator("#engine")).toContainText("No engine or powertrain details");
  await expect(page.locator("#results-vehicle")).toContainText("Engine details unavailable");
  await expect(page.locator(".category-card").first()).toBeEnabled();
  await page.locator("#trim").fill("An especially long optional trim ".repeat(2));
  await expectViewportFit(page);
  await page.locator("#year").selectOption("2021");
  await expect(page.locator(".category-card").first()).toBeDisabled();
  await page.getByRole("button", { name: "Electric · 150 kW motor" }).click();
  await expect(page.locator("#results-vehicle")).toContainText("Electric · 150 kW motor");
  await expect(page.locator(".category-card").first()).toBeEnabled();
  await expectViewportFit(page);
});

for (const failure of ["http", "invalid"]) {
  test(`catalog ${failure} failure is visible and retry recovers at repository subpath`, async ({ page }) => {
    await page.route("**/vehicle-catalog.json", route => route.fulfill({
      status: failure === "http" ? 503 : 200,
      contentType: "application/json",
      body: "{}"
    }));
    await page.goto("./");
    await expect(page.locator("#catalog-status")).toContainText("could not be loaded");
    await expect(page.locator("#make")).toBeDisabled();
    await expect(page.locator("#retry")).toBeVisible();
    await page.unroute("**/vehicle-catalog.json");
    await page.locator("#retry").click();
    await expect(page.locator("#make")).toBeEnabled();
    await expect(page.locator("#retry")).toBeHidden();
    await selectVehicle(page);
    await expect(page.locator("#summary")).toContainText("Toyota Camry");
  });
}
