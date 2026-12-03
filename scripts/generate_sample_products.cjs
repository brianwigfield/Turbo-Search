const { createHash } = require("node:crypto");
const { readFileSync, writeFileSync } = require("node:fs");
const { resolve } = require("node:path");

const root = resolve(__dirname, "..");
const priorities = [
  { name: "Performance", series: "Track", multiplier: 3 },
  { name: "Reliability", series: "Endurance", multiplier: 2 },
  { name: "Wallet-friendly", series: "Value", multiplier: 1 }
];

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function numberFor(value) {
  return createHash("sha256").update(value).digest().readUInt32BE(0);
}

function createSampleCatalog() {
  const script = readFileSync(resolve(root, "script.js"), "utf8");
  const match = script.match(/const PART_TYPES = (\{[\s\S]*?\n\});/);
  if (!match) throw new Error("Cannot find the app's PART_TYPES object; update the sample catalog generator.");
  const partTypes = JSON.parse(match[1]);
  const html = readFileSync(resolve(root, "index.html"), "utf8");
  const images = new Map(
    [...html.matchAll(/<button class="category-card"[^>]*value="([^"]+)"[^>]*>\s*<img[^>]*src="([^"]+)"/g)]
      .map(([, category, image]) => [category.replace(/&amp;/g, "&"), image])
  );
  const items = [];
  for (const [category, subcategories] of Object.entries(partTypes)) {
    const imagePath = images.get(category);
    if (!imagePath) throw new Error(`Missing category illustration for ${category}.`);
    const imageUrl = new URL(imagePath, "https://brianwigfield.github.io/Turbo-Search/").href;
    for (const subcategory of subcategories) {
      for (const priority of priorities) {
        for (let variant = 1; variant <= 10; variant++) {
          const model = String(variant).padStart(2, "0");
          const id = `demo-${slug(category)}-${slug(subcategory)}-${slug(priority.name)}-${model}`;
          const seed = numberFor(id);
          const basePrice = 500 + numberFor(`${category}/${subcategory}/${model}`) % 49501;
          items.push({
            id,
            category,
            subcategory,
            priority: priority.name,
            name: `Demo ${priority.series} ${model} - ${subcategory}`,
            description: `Fictional ${subcategory.toLowerCase()} option ${model} in the ${category} category, labeled ${priority.name} for sample browsing. Not a real product, recommendation, or verified vehicle match.`,
            priceCents: basePrice * priority.multiplier,
            currency: "USD",
            reviewCount: 1 + seed % 2400,
            stars: (25 + numberFor(`${id}/stars`) % 26) / 10,
            imageUrl,
            imageAlt: `${category} category illustration; not a product photograph`,
            isSample: true,
            fitmentVerified: false
          });
        }
      }
    }
  }
  return {
    schemaVersion: 1,
    isSample: true,
    notice: "All products, prices, review counts, and star ratings are synthetic demo data. Priority labels do not establish product quality. No inventory, availability, or vehicle fitment is verified.",
    imageNotice: "Image URLs reuse the user-supplied Turbo-Search category illustrations hosted on GitHub Pages. Images are shared within a category, not product-specific photos; no third-party scraping is used.",
    currency: "USD",
    priceUnit: "cents",
    priorities: priorities.map(priority => priority.name),
    itemsPerSubcategoryPerPriority: 10,
    categoryCount: Object.keys(partTypes).length,
    subcategoryCount: Object.values(partTypes).flat().length,
    itemCount: items.length,
    items
  };
}

if (require.main === module) {
  const { items, ...metadata } = createSampleCatalog();
  const header = JSON.stringify(metadata, null, 2).slice(0, -2);
  const contents = `${header},\n  "items": [\n${items.map(item => `    ${JSON.stringify(item)}`).join(",\n")}\n  ]\n}\n`;
  writeFileSync(resolve(root, "sample-products.json"), contents);
  console.log(`Generated ${items.length} sample products in sample-products.json.`);
}

module.exports = { createSampleCatalog };
