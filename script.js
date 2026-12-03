const $ = id => document.getElementById(id);
const compare = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" }).compare;
const priceFormatter = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
let catalog = null;
let sampleProducts = null;
let sampleProductsLoading = false;
let sampleProductsError = false;
let selectedEngine = "";
let engineUnavailable = false;
let selectedCategory = "";
let selectedPart = "";
let partMenuTrigger = null;
const categoryButtons = [...document.querySelectorAll(".category-card")];
const PART_TYPES = {
  "Brakes": ["Brake pads", "Brake rotors", "Brake calipers", "Brake drums", "Brake shoes", "Brake hoses", "Brake lines", "Master cylinders", "Brake boosters", "ABS sensors", "ABS control modules", "Parking brake cables", "Parking brake assemblies", "Brake hardware kits"],
  "Suspension": ["Shocks", "Struts", "Coil springs", "Leaf springs", "Coilover kits", "Control arms", "Ball joints", "Sway bars", "Sway bar links", "Suspension bushings", "Trailing arms", "Strut mounts", "Bump stops", "Lift and lowering kits"],
  "Wheels & tires": ["Wheels", "Tires", "Lug nuts", "Lug bolts", "Wheel studs", "Wheel spacers", "Hub-centric rings", "Valve stems", "TPMS sensors", "Wheel bearings", "Wheel hubs", "Center caps", "Tire repair kits"],
  "Steering": ["Steering racks", "Steering gearboxes", "Inner tie rods", "Outer tie rods", "Power steering pumps", "Power steering hoses", "Steering columns", "Steering shafts", "Pitman arms", "Idler arms", "Steering dampers", "Rack boots"],
  "Engine": ["Engine assemblies", "Cylinder heads", "Camshafts", "Crankshafts", "Pistons and rings", "Engine bearings", "Valves and lifters", "Head gaskets", "Engine gasket sets", "Engine mounts", "Timing belts", "Timing chains", "Timing tensioners", "Drive belts", "Belt tensioners", "Oil pumps", "Oil pans", "Valve covers"],
  "Transmission & drivetrain": ["Transmission assemblies", "Clutch kits", "Flywheels", "Torque converters", "Transmission mounts", "Transmission filters", "Transmission pans", "Shifters and cables", "CV axles", "CV joints and boots", "Driveshafts", "U-joints", "Differentials", "Transfer cases", "Axle seals"],
  "Exhaust & emissions": ["Exhaust manifolds", "Headers", "Exhaust pipes", "Mufflers", "Resonators", "Catalytic converters", "Exhaust tips", "Exhaust hangers", "Exhaust gaskets", "Oxygen sensors", "EGR valves", "EVAP purge valves", "Charcoal canisters", "PCV valves"],
  "Cooling": ["Radiators", "Water pumps", "Thermostats", "Thermostat housings", "Cooling fans", "Fan clutches", "Radiator hoses", "Coolant reservoirs", "Radiator caps", "Coolant temperature sensors", "Oil coolers", "Transmission coolers"],
  "Fuel & air intake": ["Fuel pumps", "Fuel injectors", "Fuel rails", "Fuel pressure regulators", "Fuel tanks", "Fuel lines", "Throttle bodies", "Intake manifolds", "Air intake kits", "Air intake hoses", "Mass airflow sensors", "MAP sensors", "Turbochargers", "Superchargers", "Intercoolers", "Boost hoses"],
  "Electrical & ignition": ["Batteries", "Alternators", "Starter motors", "Spark plugs", "Ignition coils", "Spark plug wires", "Distributors", "Ignition switches", "Fuses", "Relays", "Wiring harnesses", "Battery cables", "Ground straps", "Engine control modules"],
  "Heating & A/C": ["A/C compressors", "A/C condensers", "A/C evaporators", "A/C hoses", "Receiver driers", "Accumulators", "Expansion valves", "Orifice tubes", "Blower motors", "Blower resistors", "Heater cores", "Heater hoses", "Blend door actuators", "Climate controls"],
  "Lighting": ["Headlight assemblies", "Headlight bulbs", "Taillight assemblies", "Brake light bulbs", "Turn signal lights", "Fog lights", "Daytime running lights", "License plate lights", "Interior lights", "Light sockets", "Headlight switches", "Lighting ballasts"],
  "Body & exterior": ["Bumpers", "Fenders", "Hoods", "Grilles", "Doors", "Exterior mirrors", "Door handles", "Window glass", "Window regulators", "Wiper blades", "Wiper motors", "Washer pumps", "Weatherstripping", "Splash shields", "Spoilers"],
  "Interior & accessories": ["Seats", "Seat covers", "Floor mats", "Carpets", "Interior trim panels", "Door panels", "Dashboard parts", "Center consoles", "Shift knobs", "Pedal covers", "Sun visors", "Cargo liners", "Audio systems", "Phone mounts"],
  "Maintenance & filters": ["Engine oil", "Oil filters", "Engine air filters", "Cabin air filters", "Fuel filters", "Transmission fluid", "Gear oil", "Brake fluid", "Coolant", "Power steering fluid", "Washer fluid", "Grease", "Drain plugs", "Drain plug washers"]
};

function closePartMenu(restoreFocus = false) {
  const trigger = partMenuTrigger;
  $("part-menu").hidePopover();
  categoryButtons.forEach(button => button.setAttribute("aria-expanded", "false"));
  partMenuTrigger = null;
  if (restoreFocus && trigger && !trigger.disabled) trigger.focus();
}

function positionPartMenu() {
  if (!$("part-menu").matches(":popover-open") || !partMenuTrigger) return;
  const menu = $("part-menu");
  const margin = 12;
  menu.style.width = `${Math.min(320, window.innerWidth - margin * 2)}px`;
  menu.style.maxHeight = `${Math.min(400, window.innerHeight - margin * 2)}px`;
  const rect = partMenuTrigger.getBoundingClientRect();
  const height = menu.getBoundingClientRect().height;
  const below = window.innerHeight - rect.bottom - margin - 6;
  const above = rect.top - margin - 6;
  const top = below >= height || below >= above ? rect.bottom + 6 : rect.top - height - 6;
  menu.style.left = `${Math.max(margin, Math.min(rect.left, window.innerWidth - menu.offsetWidth - margin))}px`;
  menu.style.top = `${Math.max(margin, Math.min(top, window.innerHeight - height - margin))}px`;
}

function openPartMenu(button, focusLast = false) {
  closePartMenu();
  partMenuTrigger = button;
  $("part-menu-title").textContent = button.value;
  $("part-menu-items").replaceChildren();
  PART_TYPES[button.value].forEach(part => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "part-menu-item";
    item.setAttribute("role", "menuitemradio");
    item.setAttribute("aria-checked", String(part === selectedPart));
    item.tabIndex = -1;
    item.textContent = part;
    item.addEventListener("click", () => {
      selectedPart = part;
      renderCategories();
      closePartMenu(true);
    });
    $("part-menu-items").append(item);
  });
  $("part-menu").showPopover();
  button.setAttribute("aria-expanded", "true");
  positionPartMenu();
  const items = [...$("part-menu-items").children];
  (focusLast ? items.at(-1) : items.find(item => item.getAttribute("aria-checked") === "true") || items[0]).focus({ preventScroll: true });
}

$("part-menu").addEventListener("toggle", () => {
  if (!$("part-menu").matches(":popover-open")) {
    categoryButtons.forEach(button => button.setAttribute("aria-expanded", "false"));
    partMenuTrigger = null;
  }
});
document.addEventListener("click", event => {
  if ($("part-menu").matches(":popover-open") &&
      !$("part-menu").contains(event.target) &&
      !partMenuTrigger?.contains(event.target)) {
    closePartMenu();
  }
});

$("part-menu").addEventListener("keydown", event => {
  const items = [...$("part-menu-items").children];
  const index = items.indexOf(document.activeElement);
  let next;
  if (event.key === "ArrowDown") next = (index + 1) % items.length;
  else if (event.key === "ArrowUp") next = (index - 1 + items.length) % items.length;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = items.length - 1;
  else if (event.key === "Escape" || event.key === "Tab") {
    if (event.key === "Escape") event.preventDefault();
    closePartMenu(true);
    return;
  }
  if (next !== undefined) {
    event.preventDefault();
    items[next].focus();
  }
});
window.addEventListener("resize", positionPartMenu);
window.addEventListener("scroll", event => {
  if (!$("part-menu").contains(event.target)) positionPartMenu();
}, true);

function validSampleProduct(item) {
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

function createResultCard(product) {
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
  price.textContent = priceFormatter.format(product.priceCents / 100);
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

function renderResults() {
  const status = $("results-status");
  const list = $("results-list");
  status.classList.remove("error");
  $("sample-retry").hidden = true;
  list.replaceChildren();

  if ($("summary").hidden) {
    status.textContent = "Select a vehicle and part to see sample products.";
    return;
  }
  if (!selectedPart) {
    status.textContent = selectedCategory
      ? `Choose a part from ${selectedCategory} to see sample products.`
      : "Choose a category and part to see sample products.";
    return;
  }
  if (sampleProductsError) {
    status.classList.add("error");
    status.textContent = "Sample products could not be loaded. Please try again.";
    $("sample-retry").hidden = false;
    return;
  }
  if (sampleProductsLoading) {
    status.textContent = "Loading sample products…";
    return;
  }
  if (sampleProducts === null) {
    loadSampleProducts();
    return;
  }

  const priority = document.querySelector('input[name="part-priority"]:checked').value;
  const matches = sampleProducts.filter(product =>
    product.category === selectedCategory && product.subcategory === selectedPart &&
    (priority === "All" || product.priority === priority)
  );
  const preference = priority === "All" ? "All priorities" : priority;
  if (!matches.length) {
    status.textContent = `No sample products found for ${selectedPart} · ${preference}.`;
    return;
  }
  status.textContent = `${matches.length} sample product${matches.length === 1 ? "" : "s"} for ${selectedPart} · ${preference}.`;
  const cards = document.createDocumentFragment();
  matches.forEach(product => cards.append(createResultCard(product)));
  list.append(cards);
}

async function loadSampleProducts() {
  if (sampleProductsLoading) return;
  sampleProductsLoading = true;
  sampleProductsError = false;
  renderResults();
  try {
    const response = await fetch("./sample-products.json");
    if (!response.ok) throw new Error(`Sample products request failed (${response.status})`);
    const data = await response.json();
    if (data.schemaVersion !== 1 || data.isSample !== true || !Array.isArray(data.items) ||
        !data.items.every(validSampleProduct)) {
      throw new Error("The sample product database is invalid");
    }
    sampleProducts = data.items;
  } catch (error) {
    console.error("Could not load sample products:", error);
    sampleProducts = null;
    sampleProductsError = true;
  } finally {
    sampleProductsLoading = false;
    renderResults();
  }
}

function renderCategories() {
  const vehicleReady = !$("summary").hidden;
  const partReady = vehicleReady && Boolean(selectedPart);
  $("priority-filters").disabled = !partReady;
  $("priority-help").textContent = partReady
    ? "Change the priority to filter fictional sample products."
    : "Select a part type to enable the filter.";
  $("view-results").hidden = !partReady;
  categoryButtons.forEach(button => {
    button.disabled = !vehicleReady;
    button.setAttribute("aria-pressed", String(button.value === selectedCategory));
  });
  $("results-vehicle").textContent = vehicleReady
    ? $("summary").textContent.replace(/^✓ /, "")
    : "No vehicle selected";
  $("results-part").textContent = vehicleReady && selectedCategory
    ? [selectedCategory, selectedPart].filter(Boolean).join(" / ")
    : "No part selected";
  const priority = document.querySelector('input[name="part-priority"]:checked').value;
  $("results-priority").textContent = priority === "All" ? "All priorities" : priority;
  if (!vehicleReady) {
    $("category-status").textContent = "Select a vehicle above to unlock part categories.";
  } else if (selectedCategory) {
    $("category-status").textContent = selectedPart ? `Selected: ${selectedCategory} / ${selectedPart}` : `Choose a part from ${selectedCategory}.`;
  } else {
    $("category-status").textContent = "Choose a part category.";
  }
  renderResults();
}

function populate(select, values, placeholder) {
  select.replaceChildren(new Option(placeholder, ""));
  values.forEach(value => select.add(new Option(value, value)));
  select.disabled = values.length === 0;
}

function clearDetails() {
  closePartMenu();
  selectedCategory = "";
  selectedPart = "";
  document.querySelector('input[name="part-priority"][value="All"]').checked = true;
  selectedEngine = "";
  engineUnavailable = false;
  $("trim").value = "";
  $("engine").replaceChildren();
  $("options").hidden = true;
  $("summary").hidden = true;
  renderCategories();
}

function formatEngine(spec) {
  const [displacement, cylinders, turbo, supercharger, type, fuel, motor, descriptor] = spec;
  const details = [];
  if (displacement) details.push(`${displacement} L`);
  if (cylinders) details.push(`${cylinders} cyl`);
  if (turbo) details.push("Turbo");
  if (supercharger) details.push("Supercharged");
  if (type === "EV") details.push("Electric");
  else if (type && type !== fuel) details.push(type);
  if (motor) details.push(`${motor} motor`);
  if (descriptor) details.push(`Engine: ${descriptor}`);
  if (fuel && fuel !== type && !(type === "EV" && fuel === "Electricity")) details.push(`Fuel: ${fuel}`);
  return details.join(" · ");
}

function renderSummary() {
  if (!$("year").value || (!selectedEngine && !engineUnavailable)) {
    $("summary").hidden = true;
    renderCategories();
    return;
  }
  const vehicle = [$("year").value, $("make").value, $("model").value, $("trim").value.trim()]
    .filter(Boolean).join(" ");
  $("summary").textContent = `✓ ${vehicle} — ${selectedEngine || "Engine details unavailable"}`;
  $("summary").hidden = false;
  renderCategories();
}

function showEngines(specs) {
  const descriptions = [...new Set(specs.map(formatEngine).filter(Boolean))].sort(compare);
  if (!descriptions.length) {
    engineUnavailable = true;
    const message = document.createElement("p");
    message.className = "note";
    message.textContent = "No engine or powertrain details are listed for this vehicle.";
    $("engine").append(message);
    renderSummary();
    return;
  }
  descriptions.forEach(description => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chip";
    button.textContent = description;
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      $("engine").querySelectorAll(".chip").forEach(chip => {
        chip.classList.remove("on");
        chip.setAttribute("aria-pressed", "false");
      });
      button.classList.add("on");
      button.setAttribute("aria-pressed", "true");
      selectedEngine = description;
      renderSummary();
    });
    $("engine").append(button);
  });
}

$("make").addEventListener("change", () => {
  clearDetails();
  const models = catalog[$("make").value];
  populate($("model"), models ? Object.keys(models).sort(compare) : [], "Select model");
  populate($("year"), [], "Select year");
});

$("model").addEventListener("change", () => {
  clearDetails();
  const years = catalog[$("make").value]?.[$("model").value];
  populate($("year"), years ? Object.keys(years).sort((a, b) => Number(b) - Number(a)) : [], "Select year");
});

$("year").addEventListener("change", () => {
  clearDetails();
  if (!$("year").value) return;
  const specs = catalog[$("make").value][$("model").value][$("year").value];
  $("options").hidden = false;
  showEngines(specs);
});

$("trim").addEventListener("input", renderSummary);
$("priority-filters").addEventListener("change", renderCategories);
$("sample-retry").addEventListener("click", loadSampleProducts);
categoryButtons.forEach(button => {
  button.setAttribute("aria-haspopup", "menu");
  button.setAttribute("aria-controls", "part-menu-items");
  button.setAttribute("aria-expanded", "false");
  const activate = (focusLast = false) => {
    const alreadyOpen = $("part-menu").matches(":popover-open") && partMenuTrigger === button;
    if (selectedCategory !== button.value) selectedPart = "";
    selectedCategory = button.value;
    renderCategories();
    if (alreadyOpen) closePartMenu();
    else openPartMenu(button, focusLast);
  };
  button.addEventListener("click", () => activate());
  button.addEventListener("keydown", event => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!$("part-menu").matches(":popover-open")) activate(event.key === "ArrowUp");
    }
  });
});

async function loadCatalog() {
  clearDetails();
  populate($("make"), [], "Loading makes");
  populate($("model"), [], "Select model");
  populate($("year"), [], "Select year");
  $("catalog-status").textContent = "Loading the vehicle catalog…";
  $("catalog-status").classList.remove("error");
  $("retry").hidden = true;
  try {
    const response = await fetch("./vehicle-catalog.json");
    if (!response.ok) throw new Error(`Catalog request failed (${response.status})`);
    const data = await response.json();
    if (!data.vehicles || typeof data.vehicles !== "object" || Array.isArray(data.vehicles) || !Object.keys(data.vehicles).length) {
      throw new Error("The vehicle catalog is empty or invalid");
    }
    catalog = data.vehicles;
    populate($("make"), Object.keys(catalog).sort(compare), "Select make");
    $("catalog-status").textContent = `${data.makeCount.toLocaleString()} makes · ${data.modelCount.toLocaleString()} model names · ${data.minYear}–${data.maxYear} · Source snapshot ${data.sourceUpdated}`;
  } catch (error) {
    console.error("Could not load vehicle catalog:", error);
    catalog = null;
    populate($("make"), [], "Catalog unavailable");
    $("catalog-status").classList.add("error");
    $("catalog-status").textContent = "The vehicle catalog could not be loaded. Please try again.";
    $("retry").hidden = false;
  }
}

$("retry").addEventListener("click", loadCatalog);
loadCatalog();
