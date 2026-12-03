const { test, expect } = require("@playwright/test");

async function selectVehicle(page, year = "2020", trim = "") {
  await expect(page.locator("#make")).toBeEnabled();
  await page.locator("#make").selectOption("Toyota");
  await page.locator("#model").selectOption("Camry");
  await page.locator("#year").selectOption(year);
  await page.locator("#engine .chip").first().click();
  if (trim) await page.locator("#trim").fill(trim);
}

async function selectPart(page) {
  await page.getByRole("button", { name: /^Brakes Pads/ }).click();
  await page.getByRole("menuitemradio", { name: "Brake pads", exact: true }).click();
  await expect(page.locator(".result-card")).toHaveCount(30);
}

test("vehicles can be saved, selected after reload, and deduplicated including trim and engine", async ({ page }) => {
  await page.goto("./");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await expect(nav.getByRole("link")).toHaveText(["Search", "Your vehicles"]);
  await expect(nav.getByRole("link", { name: "Search" })).toHaveAttribute("aria-current", "page");
  const steps = page.getByRole("navigation", { name: "Build your selection" });
  await expect(steps.getByRole("link")).toHaveText(["01 Vehicle", "02 Parts", "03 Results"]);
  await expect(steps.getByRole("link", { name: "02 Parts" })).toHaveAttribute("href", "#categories");
  await expect(page.locator("#save-vehicle")).toBeHidden();
  await expect(page.locator("#saved-vehicle-field")).toBeHidden();
  await selectVehicle(page, "2020", "XLE");
  await expect(page.locator("#catalog-status")).toBeHidden();
  await expect(page.locator("#vehicle")).not.toContainText("Source");
  await expect(page.locator("#vehicle")).not.toContainText("snapshot");
  const engine = await page.locator("#engine .chip.on").textContent();
  expect((await page.locator("#summary").boundingBox()).height).toBeLessThanOrEqual(1);
  await expect(page.locator("#save-vehicle")).toHaveCSS("background-color", "rgb(255, 106, 0)");
  await page.getByRole("button", { name: "Save to Your vehicles" }).click();
  await expect(page.locator("#save-vehicle")).toBeHidden();
  await expect(page.locator("#vehicle-saved")).toBeVisible();
  await expect(page.locator("#manual-vehicle")).toBeHidden();
  await expect(page.locator("#saved-vehicle-field")).toBeVisible();
  await expect(page.locator("#saved-vehicle")).not.toHaveValue("");
  await expect(page.locator("#saved-vehicle")).toBeFocused();
  await expect(page.locator("#saved-status")).toHaveText("Saved to Your vehicles in this browser.");
  await expect(page.locator("#summary")).toContainText("2020 Toyota Camry XLE");
  await expect.poll(() => page.locator("#categories").evaluate(el => Math.abs(el.getBoundingClientRect().top - 20))).toBeLessThan(4);
  await page.locator("#saved-vehicle").selectOption("");
  await selectVehicle(page, "2020", " xle ");
  await expect(page.locator("#save-vehicle")).toBeHidden();
  await page.reload();
  await expect(page.locator("#saved-vehicle option")).toHaveCount(2);
  const savedId = await page.locator("#saved-vehicle option").nth(1).getAttribute("value");
  await page.locator("#saved-vehicle").selectOption(savedId);
  await expect(page.locator("#summary")).toContainText("2020 Toyota Camry XLE");
  await expect(page.locator("#summary")).toContainText(engine);
  await expect(page.locator("#manual-vehicle")).toBeHidden();
  await selectPart(page);
  await page.getByRole("radio", { name: /^Reliability/ }).check();
  await page.locator("#saved-vehicle").selectOption("");
  await expect(page.locator("#manual-vehicle")).toBeVisible();
  await expect(page.locator(".result-card")).toHaveCount(0);
  await expect(page.getByRole("radio", { name: /^All/ })).toBeChecked();
  await selectVehicle(page, "2020", "XLE");
  await expect(page.locator("#save-vehicle")).toBeHidden();
  await page.locator("#engine .chip").nth(1).click();
  await expect(page.locator("#save-vehicle")).toBeVisible();
  await page.locator("#save-vehicle").click();
  await expect(page.locator("#saved-vehicle option")).toHaveCount(3);
  await page.locator("#saved-vehicle").selectOption("");
  await selectVehicle(page, "2020", "SE");
  await page.locator("#engine .chip").nth(1).click();
  await expect(page.locator("#save-vehicle")).toBeVisible();
  await page.locator("#save-vehicle").click();
  await expect(page.locator("#saved-vehicle option")).toHaveCount(4);
});

test("wishlist auto-saves vehicles, stays isolated per vehicle, and can be revisited and removed", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Your vehicles" }).click();
  await expect(page.getByRole("heading", { name: "No saved vehicles yet" })).toBeVisible();
  const vehiclesNav = page.getByRole("navigation", { name: "Main navigation" });
  await expect(vehiclesNav.getByRole("link", { name: "Your vehicles" })).toHaveAttribute("aria-current", "page");
  await vehiclesNav.getByRole("link", { name: "Search" }).click();
  await expect(page).toHaveURL(/\/Turbo-Search\/$/);
  await expect(page.locator("#make")).toBeEnabled();
  await page.goBack();
  await page.getByRole("link", { name: "Add a vehicle", exact: true }).click();
  await selectVehicle(page);
  await selectPart(page);
  const firstProduct = await page.locator(".result-name").first().textContent();
  await page.locator(".wishlist-toggle").first().click();
  await expect(page.locator(".wishlist-toggle").first()).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#vehicle-saved")).toBeVisible();
  await expect(page.locator("#wishlist-status")).toContainText("Vehicle saved");
  await page.reload();
  const firstId = await page.locator("#saved-vehicle option").nth(1).getAttribute("value");
  await page.locator("#saved-vehicle").selectOption(firstId);
  await selectPart(page);
  await expect(page.locator(".wishlist-toggle").first()).toHaveAttribute("aria-pressed", "true");
  await page.locator(".wishlist-toggle").first().click();
  await expect(page.locator(".wishlist-toggle").first()).toHaveAttribute("aria-pressed", "false");
  await page.locator(".wishlist-toggle").first().click();
  await page.locator("#saved-vehicle").selectOption("");
  await selectVehicle(page, "2019");
  await selectPart(page);
  await expect(page.locator(".wishlist-toggle").first()).toHaveAttribute("aria-pressed", "false");
  await page.locator(".wishlist-toggle").nth(1).click();
  const secondProduct = await page.locator(".result-name").nth(1).textContent();
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Your vehicles" }).click();
  await expect(page.locator(".saved-vehicle-card")).toHaveCount(2);
  const firstVehicle = page.locator(".saved-vehicle-card").filter({ has: page.getByRole("heading", { name: "2020 Toyota Camry", exact: true }) });
  const secondVehicle = page.locator(".saved-vehicle-card").filter({ has: page.getByRole("heading", { name: "2019 Toyota Camry", exact: true }) });
  await expect(firstVehicle.locator(".result-name")).toHaveText(firstProduct);
  await expect(secondVehicle.locator(".result-name")).toHaveText(secondProduct);
  await page.reload();
  await expect(firstVehicle.locator(".result-name")).toHaveText(firstProduct);
  await firstVehicle.getByRole("link", { name: "Find parts for this vehicle" }).click();
  expect(new URL(page.url()).search).toBe("");
  expect(new URL(page.url()).hash).toContain(firstId);
  await expect(page.locator("#saved-vehicle")).toHaveValue(firstId);
  await expect(page.locator("#results-vehicle")).toContainText("2020 Toyota Camry");
  await selectPart(page);
  await expect(page.locator(".wishlist-toggle").first()).toHaveText("Remove from wishlist");
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Your vehicles" }).click();
  await firstVehicle.getByRole("button", { name: "Remove from wishlist" }).click();
  await expect(firstVehicle.getByRole("heading", { name: "Wishlist (0)", exact: true })).toBeVisible();
  await expect(secondVehicle.locator(".result-card")).toHaveCount(1);
  await page.reload();
  await expect(firstVehicle.locator(".result-card")).toHaveCount(0);
  await expect(secondVehicle.locator(".result-card")).toHaveCount(1);
});

test("saved vehicles and wishlists remain usable without loading either catalog", async ({ page }) => {
  await page.route("**/vehicle-catalog.json", route => route.fulfill({
    contentType: "application/json",
    body: JSON.stringify({ vehicles: { Example: { Model: { 2020: [] } } } })
  }));
  await page.goto("./");
  await page.locator("#make").selectOption("Example");
  await page.locator("#model").selectOption("Model");
  await page.locator("#year").selectOption("2020");
  await expect(page.locator("#summary")).toContainText("Engine details unavailable");
  await selectPart(page);
  await page.locator(".wishlist-toggle").first().click();
  await page.route("**/vehicle-catalog.json", route => route.abort());
  await page.reload();
  await expect(page.locator("#catalog-status")).toContainText("could not be loaded");
  const savedId = await page.locator("#saved-vehicle option").nth(1).getAttribute("value");
  await page.locator("#saved-vehicle").selectOption(savedId);
  await expect(page.locator("#summary")).toContainText("2020 Example Model");
  await expect(page.locator(".category-card").first()).toBeEnabled();
  await page.route("**/sample-products.json", route => route.abort());
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Your vehicles" }).click();
  await expect(page.locator(".saved-vehicle-card")).toHaveCount(1);
  await expect(page.locator(".result-name")).toContainText("Brake pads");
  await expect(page.getByRole("button", { name: "Remove from wishlist" })).toBeVisible();
});

test("failed storage writes never report success or create a partial vehicle wishlist", async ({ page }) => {
  await page.addInitScript(() => {
    window.blockVehicleWrites = true;
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (...args) {
      if (window.blockVehicleWrites) throw new DOMException("Storage full", "QuotaExceededError");
      return setItem.apply(this, args);
    };
  });
  await page.goto("./");
  await selectVehicle(page);
  await page.locator("#save-vehicle").click();
  await expect(page.locator("#saved-status")).toContainText("could not be saved");
  await expect(page.locator("#vehicle-saved")).toBeHidden();
  await selectPart(page);
  await page.locator(".wishlist-toggle").first().click();
  await expect(page.locator("#wishlist-status")).toContainText("could not be updated");
  await expect(page.locator(".wishlist-toggle").first()).toHaveAttribute("aria-pressed", "false");
  expect(await page.evaluate(() => VehicleStorage.read())).toEqual([]);
  await page.evaluate(() => { window.blockVehicleWrites = false; });
  await page.locator(".wishlist-toggle").first().click();
  await expect(page.locator(".wishlist-toggle").first()).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#saved-status")).toBeEmpty();
  await expect(page.locator("#vehicle-saved")).toBeVisible();
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Your vehicles" }).click();
  await page.locator(".wishlist-remove").click();
  await expect(page.locator("#library-status")).toContainText("could not be removed");
  await expect(page.locator(".result-card")).toHaveCount(1);
  await page.evaluate(() => { window.blockVehicleWrites = false; });
  await page.locator(".wishlist-remove").click();
  await expect(page.locator(".result-card")).toHaveCount(0);
});

test("corrupt local data is reported without being overwritten and retry recovers", async ({ page }) => {
  await page.goto("./");
  await page.evaluate(() => localStorage.setItem(VehicleStorage.key, "{broken"));
  await page.reload();
  await expect(page.locator("#saved-status")).toContainText("could not be loaded");
  await selectVehicle(page);
  await page.locator("#save-vehicle").click();
  await expect(page.locator("#saved-status")).toContainText("could not be saved");
  expect(await page.evaluate(() => localStorage.getItem(VehicleStorage.key))).toBe("{broken");
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Your vehicles" }).click();
  await expect(page.locator("#library-status")).toContainText("could not be loaded");
  await expect(page.locator("#empty-vehicles")).toBeHidden();
  await page.evaluate(() => localStorage.removeItem(VehicleStorage.key));
  await page.locator("#library-retry").click();
  await expect(page.locator("#empty-vehicles")).toBeVisible();
  await expect(page.locator("#library-status")).toBeEmpty();
});

test("storage access failures are explicit on both pages", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new DOMException("Storage blocked", "SecurityError"); };
  });
  await page.goto("./");
  await expect(page.locator("#saved-status")).toContainText("could not be loaded");
  await selectVehicle(page);
  await page.locator("#save-vehicle").click();
  await expect(page.locator("#saved-status")).toContainText("could not be saved");
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Your vehicles" }).click();
  await expect(page.locator("#library-status")).toContainText("could not be loaded");
  await expect(page.locator("#library-retry")).toBeVisible();
});

test("wishlists update across tabs and Your vehicles fits narrow and wide screens", async ({ page, context }) => {
  await page.goto("./");
  await selectVehicle(page, "2020", "X".repeat(80));
  await selectPart(page);
  await page.locator(".wishlist-toggle").first().click();
  await page.setViewportSize({ width: 320, height: 900 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const library = await context.newPage();
  await library.goto("./your-vehicles.html");
  await expect(library.locator(".result-card")).toHaveCount(1);
  await page.locator(".wishlist-toggle").nth(1).click();
  await expect(library.locator(".result-card")).toHaveCount(2);
  await page.locator(".wishlist-toggle").nth(2).click();
  await expect(library.locator(".result-card")).toHaveCount(3);
  for (const [width, columns] of [[320, 1], [375, 1], [430, 1], [560, 1], [561, 2], [700, 2], [768, 2], [900, 2], [901, 3], [1024, 3], [1440, 3]]) {
    await library.setViewportSize({ width, height: 900 });
    expect(await library.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const resultColumns = await library.locator(".result-card").evaluateAll(cards => new Set(cards.map(card => Math.round(card.getBoundingClientRect().left))).size);
    expect(resultColumns).toBe(columns);
    for (const button of await library.locator(".action-button").all()) {
      expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    if (width <= 560) {
      const cards = library.locator(".result-card");
      const first = await cards.nth(0).boundingBox();
      const second = await cards.nth(1).boundingBox();
      expect(second.y).toBeGreaterThanOrEqual(first.y + first.height);
    }
  }
  await library.locator(".wishlist-remove").first().click();
  await expect(page.locator(".wishlist-toggle").first()).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".wishlist-toggle").nth(1)).toHaveAttribute("aria-pressed", "true");
  await library.close();
});
