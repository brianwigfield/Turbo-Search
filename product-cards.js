const ProductCards = (() => {
  const prices = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

  function isValid(item) {
    const textFields = ["id", "category", "subcategory", "priority", "name", "description", "imageUrl", "imageAlt"];
    if (!item || !textFields.every(field => typeof item[field] === "string" && item[field].trim()) ||
        item.isSample !== true || item.fitmentVerified !== false || item.currency !== "USD" ||
        !Number.isSafeInteger(item.priceCents) || item.priceCents < 0 ||
        !Number.isSafeInteger(item.reviewCount) || item.reviewCount < 0 ||
        !Number.isFinite(item.stars) || item.stars < 0 || item.stars > 5) return false;
    try {
      return ["http:", "https:"].includes(new URL(item.imageUrl, document.baseURI).protocol);
    } catch {
      return false;
    }
  }

  function create(product) {
    const card = document.createElement("li");
    card.className = "result-card";
    card.dataset.productId = product.id;

    const image = document.createElement("img");
    image.className = "result-image";
    image.src = product.imageUrl;
    image.alt = product.imageAlt;
    image.width = 52;
    image.height = 52;
    image.loading = "lazy";
    image.decoding = "async";

    const info = document.createElement("div");
    info.className = "result-info";
    const name = document.createElement("h3");
    name.className = "result-name";
    name.textContent = product.name;
    const price = document.createElement("p");
    price.className = "result-price";
    price.textContent = prices.format(product.priceCents / 100);
    const rating = document.createElement("p");
    rating.className = "result-rating";
    rating.textContent = `${product.stars.toFixed(1)} / 5 stars · ${product.reviewCount.toLocaleString("en-US")} sample reviews`;
    const priority = document.createElement("p");
    priority.className = "result-priority";
    priority.textContent = `${product.priority} · sample`;
    const description = document.createElement("p");
    description.className = "result-description";
    description.textContent = product.description;
    info.append(name, price, rating, priority, description);
    card.append(image, info);
    return card;
  }

  return { isValid, create };
})();
