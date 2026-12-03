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

  function reviews(count) {
    return `${count.toLocaleString("en-US")} review${count === 1 ? "" : "s"}`;
  }

  function stars(value) {
    const meter = document.createElement("span");
    meter.className = "stars";
    meter.setAttribute("role", "img");
    meter.setAttribute("aria-label", `${value.toFixed(1)} out of 5 stars`);
    const fill = document.createElement("span");
    fill.className = "stars-fill";
    fill.style.width = `${Math.max(0, Math.min(5, value)) / 5 * 100}%`;
    meter.append(fill);
    return meter;
  }

  function create(product) {
    const card = document.createElement("li");
    card.className = "result-card";
    card.dataset.productId = product.id;

    const image = document.createElement("img");
    image.className = "result-image";
    image.src = product.imageUrl;
    image.alt = product.imageAlt;
    image.width = 72;
    image.height = 72;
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
    rating.append(stars(product.stars), document.createTextNode(`${product.stars.toFixed(1)} (${reviews(product.reviewCount)})`));
    const priority = document.createElement("p");
    priority.className = "result-priority";
    priority.textContent = product.priority;
    const description = document.createElement("p");
    description.className = "result-description";
    description.textContent = product.description;
    const actions = document.createElement("div");
    actions.className = "result-actions";
    info.append(name, rating, price, priority, description, actions);
    card.append(image, info);
    return card;
  }

  return { isValid, create, stars, reviews, formatPrice: cents => prices.format(cents / 100) };
})();
