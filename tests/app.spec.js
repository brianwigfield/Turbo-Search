const { test, expect } = require("@playwright/test");
const sampleCatalog = require("../sample-products.json");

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

async function selectPart(page, categoryName, partName) {
  await page.locator(".category-card").filter({ has: page.locator(".category-name", { hasText: categoryName }) }).click();
  await page.getByRole("menuitemradio", { name: partName, exact: true }).click();
}

async function expectSampleResults(page, category, part, priority) {
  const expected = sampleCatalog.items.filter(item =>
    item.category === category && item.subcategory === part &&
    (priority === "All" || item.priority === priority)
  );
  const cards = page.locator("#results-list .result-card");
  await expect(cards).toHaveCount(expected.length);
  expect(await cards.evaluateAll(items => items.map(item => item.dataset.productId))).toEqual(expected.map(item => item.id));
  return expected;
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
    const steps = page.getByRole("navigation", { name: "Build your selection" });
    await expect(steps.getByRole("link")).toHaveText(["01 Vehicle", "02 Parts", "03 Results"]);
    for (const step of await steps.getByRole("link").all()) {
      const bounds = await step.boundingBox();
      expect(bounds.width).toBeGreaterThanOrEqual(44);
      expect(bounds.height).toBeGreaterThanOrEqual(44);
    }
    await expect(page.locator("#make")).toBeEnabled();
    await page.evaluate(() => document.fonts.ready);
    if (width <= 700) {
      for (const selector of [".row", ".category-grid"]) {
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
    }
    const filterRows = await page.locator(".priority-option").evaluateAll(options => new Set(options.map(option => Math.round(option.getBoundingClientRect().top))).size);
    expect(filterRows).toBe(1);
    expect(await page.locator(".priority-option span").first().evaluate(element => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(12);
    for (const option of await page.locator(".priority-option").all()) {
      expect((await option.boundingBox()).width).toBeGreaterThanOrEqual(44);
    }
    const categories = await page.locator("#categories").boundingBox();
    const results = await page.locator("#results").boundingBox();
    expect(results.y).toBeGreaterThanOrEqual(categories.y + categories.height);
    await expect(page.locator(".category-card")).toHaveCount(15);
    await expect(page.locator(".category-card").first()).toBeDisabled();
    await expect(page.getByRole("radio").first()).toBeDisabled();
    await expectViewportFit(page);
    await selectVehicle(page);
    await page.locator("#trim").fill("XLE");
    await expect(page.locator("#results-vehicle")).toContainText("2020 Toyota Camry XLE");
    await expectViewportFit(page);
    for (const control of await page.locator("select:visible, #trim, .chip, .category-card, .priority-option, .action-button:visible").all()) {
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
    await expect(page.locator("#results-status")).toHaveText("10 products for Brake rotors · Wallet-friendly.");
    await expect(page.locator("#results-list .result-card")).toHaveCount(10);
    await expect(page.locator(".results-disclosure")).toContainText("fictional");
    await expectViewportFit(page);
    expect(await page.locator(".category-icon").evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);
    await page.locator("#year").selectOption("2019");
    await expect(page.locator("#results-vehicle")).toHaveText("No vehicle selected");
    await expect(page.locator("#results-list .result-card")).toHaveCount(0);
    await expect(page.getByRole("radio").first()).toBeDisabled();
    await expect(page.getByRole("radio", { name: /^All/ })).toBeChecked();
    expect(errors).toEqual([]);
  });
}

test("results follow the selected part and all priority filters", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("./");
  await selectVehicle(page);
  await selectPart(page, "Brakes", "Brake pads");
  await expect.poll(() => page.locator("#results").evaluate(el => Math.abs(el.getBoundingClientRect().top - 20))).toBeLessThan(4);
  await expect(page.getByRole("button", { name: /^Brakes Pads/ })).toBeFocused();

  const allProducts = await expectSampleResults(page, "Brakes", "Brake pads", "All");
  expect(allProducts).toHaveLength(30);
  await expect(page.locator("#results-status")).toHaveText("30 products for Brake pads · All priorities.");
  const first = page.locator(".result-card").first();
  await expect(first.locator(".result-name")).toHaveText(allProducts[0].name);
  await expect(first.locator(".result-description")).toHaveText(allProducts[0].description);
  await expect(first.locator(".result-price")).toHaveText(new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(allProducts[0].priceCents / 100));
  await expect(first.locator(".result-rating")).toHaveText(`${allProducts[0].stars.toFixed(1)} (${allProducts[0].reviewCount.toLocaleString("en-US")} reviews)`);
  const stars = first.getByRole("img", { name: `${allProducts[0].stars.toFixed(1)} out of 5 stars` });
  await expect(stars).toBeVisible();
  await expect(stars.locator(".stars-fill")).toHaveAttribute("style", `width: ${allProducts[0].stars / 5 * 100}%;`);
  await expect(first.locator("img")).toHaveAttribute("src", allProducts[0].imageUrl);
  await expect(first.locator("img")).toHaveAttribute("alt", allProducts[0].imageAlt);
  await expect(page.locator(".results-disclosure")).toContainText("vehicle fitment is not verified");

  for (const priority of ["Performance", "Reliability", "Wallet-friendly", "All"]) {
    await page.getByRole("radio", { name: new RegExp(`^${priority}`) }).check();
    const products = await expectSampleResults(page, "Brakes", "Brake pads", priority);
    expect(products).toHaveLength(priority === "All" ? 30 : 10);
  }
  await page.getByRole("radio", { name: /^Reliability/ }).check();
  await selectPart(page, "Brakes", "Brake rotors");
  await expectSampleResults(page, "Brakes", "Brake rotors", "Reliability");
  await selectPart(page, "Engine", "Timing belts");
  await expectSampleResults(page, "Engine", "Timing belts", "Reliability");
  await expectViewportFit(page);
});

test("results tiles can be compared side by side in a modal", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("./");
  await selectVehicle(page);
  await selectPart(page, "Brakes", "Brake pads");
  const products = await expectSampleResults(page, "Brakes", "Brake pads", "All");
  const toggles = page.locator(".compare-toggle");
  await expect(page.locator("#compare-tray")).toBeHidden();
  await toggles.nth(0).click();
  await expect(toggles.nth(0)).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#compare-open")).toBeDisabled();
  await toggles.nth(1).click();
  await toggles.nth(2).click();
  await expect(page.locator("#compare-count")).toHaveText("3 of 3 selected to compare");
  await expect(toggles.nth(3)).toBeDisabled();
  await page.getByRole("radio", { name: /^Performance/ }).check();
  await expect(page.locator("#compare-count")).toHaveText("3 of 3 selected to compare");
  await page.locator("#compare-open").click();
  const dialog = page.getByRole("dialog", { name: "Compare parts" });
  await expect(dialog).toBeVisible();
  await expect(page.locator("#compare-close")).toBeFocused();
  await expect(dialog.locator("thead th")).toHaveText(products.slice(0, 3).map(product => product.name));
  await expect(dialog.getByRole("img", { name: /out of 5 stars/ })).toHaveCount(3);
  const cheapest = products.slice(0, 3).reduce((best, product) => product.priceCents < best.priceCents ? product : best);
  await expect(dialog.locator("tbody tr").first().locator("td.best")).toHaveCount(1);
  await expect(dialog.locator("tbody tr").first().locator("td.best")).toContainText(new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cheapest.priceCents / 100));
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.locator("#compare-open")).toBeFocused();
  await page.locator("#compare-clear").click();
  await expect(page.locator("#compare-tray")).toBeHidden();
  await toggles.nth(0).click();
  await toggles.nth(1).click();
  await selectPart(page, "Brakes", "Brake rotors");
  await expect(page.locator("#compare-tray")).toBeHidden();

  await page.setViewportSize({ width: 320, height: 700 });
  await toggles.nth(0).click();
  await toggles.nth(1).click();
  await page.locator("#compare-open").click();
  const box = await dialog.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  expect(await page.locator(".compare-scroll").evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  await page.locator("#compare-close").click();
  await expect(dialog).toBeHidden();
});

for (const failure of ["http", "invalid"]) {
  test(`sample products ${failure} failure is visible and retry recovers`, async ({ page }) => {
    await page.route("**/sample-products.json", route => route.fulfill({
      status: failure === "http" ? 503 : 200,
      contentType: "application/json",
      body: JSON.stringify(failure === "http" ? {} : { schemaVersion: 1, isSample: true, items: [{}] })
    }));
    await page.goto("./");
    await selectVehicle(page);
    await selectPart(page, "Brakes", "Brake pads");
    await expect(page.locator("#results-status")).toHaveText("Products could not be loaded. Please try again.");
    await expect(page.locator("#products-retry")).toBeVisible();
    await expect(page.locator("#results-list .result-card")).toHaveCount(0);
    await page.unroute("**/sample-products.json");
    await page.locator("#products-retry").click();
    await expectSampleResults(page, "Brakes", "Brake pads", "All");
    await expect(page.locator("#products-retry")).toBeHidden();
  });
}

test("an empty sample database shows a no-results state", async ({ page }) => {
  await page.route("**/sample-products.json", route => route.fulfill({
    contentType: "application/json",
    body: JSON.stringify({ schemaVersion: 1, isSample: true, items: [] })
  }));
  await page.goto("./");
  await selectVehicle(page);
  await selectPart(page, "Brakes", "Brake pads");
  await expect(page.locator("#results-status")).toHaveText("No products found for Brake pads · All priorities.");
  await expect(page.locator("#results-list .result-card")).toHaveCount(0);
  await expect(page.locator("#products-retry")).toBeHidden();
});

test("loading uses the latest part and priority without duplicate requests", async ({ page }) => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  let requests = 0;
  await page.route("**/sample-products.json", async route => {
    requests++;
    await gate;
    await route.continue();
  });
  try {
    await page.goto("./");
    await selectVehicle(page);
    await selectPart(page, "Brakes", "Brake pads");
    await expect(page.locator("#results-status")).toHaveText("Loading products…");
    await page.getByRole("radio", { name: /^Reliability/ }).check();
    await selectPart(page, "Engine", "Timing belts");
    await expect(page.locator("#results-status")).toHaveText("Loading products…");
    release();
    await expectSampleResults(page, "Engine", "Timing belts", "Reliability");
    expect(requests).toBe(1);
  } finally {
    release();
  }
});

test("a vehicle reset does not restore results from a pending request", async ({ page }) => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route("**/sample-products.json", async route => {
    await gate;
    await route.continue();
  });
  try {
    await page.goto("./");
    await selectVehicle(page);
    await selectPart(page, "Brakes", "Brake pads");
    await expect(page.locator("#results-status")).toHaveText("Loading products…");
    await page.locator("#year").selectOption("2019");
    const response = page.waitForResponse("**/sample-products.json");
    release();
    await response;
    await page.waitForFunction(() => !sampleProductsLoading);
    await expect(page.locator("#results-status")).toHaveText("Select a vehicle and part to see products.");
    await expect(page.locator("#results-list .result-card")).toHaveCount(0);
    await expect(page.getByRole("radio", { name: /^All/ })).toBeChecked();
  } finally {
    release();
  }
});

test("Results sits below the selections with 3, 2, or 1 tile columns and no sample wording", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await selectVehicle(page);
  await selectPart(page, "Brakes", "Brake pads");
  await expect(page.locator("#results-list .result-card")).toHaveCount(30);
  for (const [width, columns, categoryColumns] of [[1440, 3, 3], [1024, 3, 3], [901, 3, 3], [900, 2, 2], [768, 2, 2], [701, 2, 2], [700, 2, 1], [561, 2, 1], [560, 1, 1], [375, 1, 1], [320, 1, 1]]) {
    await page.setViewportSize({ width, height: 900 });
    const categories = await page.locator("#categories").boundingBox();
    const results = await page.locator("#results").boundingBox();
    expect(results.y).toBeGreaterThanOrEqual(categories.y + categories.height);
    expect(results.x).toBeCloseTo(categories.x, 0);
    expect(results.width).toBeCloseTo(categories.width, 0);
    const columnCount = await page.locator(".result-card").evaluateAll(cards => new Set(cards.slice(0, 6).map(card => Math.round(card.getBoundingClientRect().left))).size);
    expect(columnCount).toBe(columns);
    const categoryColumnCount = await page.locator(".category-card").evaluateAll(cards => new Set(cards.map(card => Math.round(card.getBoundingClientRect().left))).size);
    expect(categoryColumnCount).toBe(categoryColumns);
    await expectViewportFit(page);
  }
  expect(await page.locator("body").innerText()).not.toMatch(/sample/i);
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
