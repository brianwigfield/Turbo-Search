const { test, expect } = require("@playwright/test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { createSampleCatalog } = require("../scripts/generate_sample_products.cjs");

const sampleCatalog = JSON.parse(readFileSync(resolve(__dirname, "../sample-products.json"), "utf8"));

test("sample database covers every app subcategory and priority with complete, unique items", async ({ page }) => {
  await page.goto("./");
  const partTypes = await page.evaluate(() => PART_TYPES);
  const priorities = await page.locator('input[name="part-priority"]').evaluateAll(inputs =>
    inputs.map(input => input.value).filter(value => value !== "All")
  );
  const expectedGroups = new Map();
  for (const [category, subcategories] of Object.entries(partTypes)) {
    for (const subcategory of subcategories) {
      for (const priority of priorities) {
        expectedGroups.set(JSON.stringify([category, subcategory, priority]), 0);
      }
    }
  }
  const ids = new Set();
  const names = new Set();
  for (const item of sampleCatalog.items) {
    const group = JSON.stringify([item.category, item.subcategory, item.priority]);
    assert.ok(expectedGroups.has(group), item.id);
    expectedGroups.set(group, expectedGroups.get(group) + 1);
    assert.ok(!ids.has(item.id), item.id);
    assert.ok(!names.has(item.name), item.name);
    ids.add(item.id);
    names.add(item.name);
    assert.match(item.id, /^demo-[a-z0-9-]+$/);
    assert.ok(item.name.trim().length > 0, item.id);
    assert.ok(item.description.trim().length > 0, item.id);
    assert.ok(Number.isInteger(item.priceCents) && item.priceCents > 0, item.id);
    assert.equal(item.currency, "USD", item.id);
    assert.ok(Number.isInteger(item.reviewCount) && item.reviewCount > 0, item.id);
    assert.ok(Number.isFinite(item.stars) && item.stars >= 0 && item.stars <= 5, item.id);
    assert.ok(item.imageAlt.trim().length > 0, item.id);
    assert.equal(item.isSample, true, item.id);
    assert.equal(item.fitmentVerified, false, item.id);
    const image = new URL(item.imageUrl);
    assert.equal(image.origin, "https://brianwigfield.github.io", item.id);
    assert.match(image.pathname, /^\/Turbo-Search\/icons\/turbo-icon-[a-z]+\.svg$/);
  }
  for (const [group, count] of expectedGroups) {
    assert.ok(count >= 10, group);
  }
  expect(sampleCatalog.priorities).toEqual(priorities);
  expect(sampleCatalog.categoryCount).toBe(Object.keys(partTypes).length);
  expect(sampleCatalog.subcategoryCount).toBe(Object.values(partTypes).flat().length);
  expect(sampleCatalog.itemCount).toBe(sampleCatalog.items.length);
  expect(sampleCatalog.isSample).toBe(true);
  assert.deepEqual(sampleCatalog, createSampleCatalog());
});

test("sample database and every category image load at the repository subpath", async ({ page, request }) => {
  const response = await request.get("./sample-products.json");
  expect(response.ok()).toBe(true);
  assert.deepEqual(await response.json(), sampleCatalog);
  await page.goto("./");
  const appImages = await page.locator(".category-card").evaluateAll(cards =>
    Object.fromEntries(cards.map(card => [card.value, card.querySelector("img").getAttribute("src")]))
  );
  for (const category of Object.keys(appImages)) {
    const items = sampleCatalog.items.filter(item => item.category === category);
    const expectedUrl = new URL(appImages[category], "https://brianwigfield.github.io/Turbo-Search/").href;
    expect(items.every(item => item.imageUrl === expectedUrl)).toBe(true);
    const image = await request.get(`./${appImages[category]}`);
    expect(image.ok()).toBe(true);
    expect(image.headers()["content-type"]).toContain("image/svg+xml");
    expect(await image.text()).toContain("<svg");
  }
  await expect(page.locator("#results-heading")).toHaveText("4. Results");
  await expect(page.locator("#results > .badge")).toHaveCount(0);
  await expect(page.locator(".results-disclosure")).toContainText("fictional");
});
