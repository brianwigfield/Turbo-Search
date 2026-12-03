const $ = id => document.getElementById(id);
const compare = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" }).compare;
let catalog = null;
let savedVehicles = [];
let selectedSavedVehicle = null;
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
  if (restoreFocus && trigger && !trigger.disabled) trigger.focus({ preventScroll: restoreFocus === "quiet" });
}

let pendingResultsScroll = false;

function scrollToSection(id) {
  pendingResultsScroll = id === "results" && sampleProductsLoading;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  $(id).scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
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
      closePartMenu("quiet");
      scrollToSection("results");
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

function currentVehicle() {
  if (selectedSavedVehicle) return selectedSavedVehicle;
  if (!$("year").value || (!selectedEngine && !engineUnavailable)) return null;
  return {
    year: $("year").value,
    make: $("make").value,
    model: $("model").value,
    engine: selectedEngine,
    trim: $("trim").value.trim()
  };
}

function renderVehicleControls() {
  const vehicle = currentVehicle();
  const saved = vehicle && savedVehicles.find(item => VehicleStorage.matches(item, vehicle));
  $("save-vehicle").hidden = !vehicle || Boolean(saved);
  $("vehicle-saved").hidden = !saved;
  $("manual-vehicle").hidden = Boolean(selectedSavedVehicle);
}

function updateWishlistButtons() {
  const vehicle = currentVehicle();
  const saved = vehicle && savedVehicles.find(item => VehicleStorage.matches(item, vehicle));
  document.querySelectorAll(".wishlist-toggle").forEach(button => {
    const wished = Boolean(saved?.wishlist.some(product => product.id === button.dataset.productId));
    button.textContent = wished ? "Remove from wishlist" : "Add to wishlist";
    button.setAttribute("aria-label", `${button.textContent}: ${button.dataset.productName}`);
    button.setAttribute("aria-pressed", String(wished));
  });
}

function updateSavedVehicles(vehicles) {
  savedVehicles = vehicles;
  if (selectedSavedVehicle) {
    const updated = vehicles.find(vehicle => vehicle.id === selectedSavedVehicle.id);
    if (updated) selectedSavedVehicle = updated;
    else {
      clearDetails();
      $("make").value = "";
      populate($("model"), [], "Select model");
      populate($("year"), [], "Select year");
    }
  }
  $("saved-vehicle").replaceChildren(new Option("Select a vehicle manually", ""));
  vehicles.forEach(vehicle => {
    $("saved-vehicle").add(new Option(
      `${VehicleStorage.label(vehicle)} — ${vehicle.engine || "Engine details unavailable"}`, vehicle.id
    ));
  });
  $("saved-vehicle").value = selectedSavedVehicle?.id || "";
  $("saved-vehicle-field").hidden = vehicles.length === 0;
  $("saved-retry").hidden = true;
  if ($("saved-status").classList.contains("error")) {
    $("saved-status").textContent = "";
    $("saved-status").classList.remove("error");
  }
  renderVehicleControls();
  updateWishlistButtons();
}

function refreshSavedVehicles() {
  try {
    updateSavedVehicles(VehicleStorage.read());
    $("saved-status").textContent = "";
    $("saved-status").classList.remove("error");
    $("saved-retry").hidden = true;
    return true;
  } catch (error) {
    console.error("Could not load saved vehicles:", error);
    $("saved-status").textContent = "Saved vehicles could not be loaded. Check browser storage permissions and retry. Existing saved data has not been changed.";
    $("saved-status").classList.add("error");
    $("saved-retry").hidden = false;
    return false;
  }
}

function useSavedVehicle(id) {
  const vehicle = savedVehicles.find(item => item.id === id);
  clearDetails();
  if (id && !vehicle) {
    $("saved-status").textContent = "That vehicle is not saved in this browser. Select another vehicle.";
    $("saved-status").classList.add("error");
    return;
  }
  selectedSavedVehicle = vehicle || null;
  $("saved-vehicle").value = id;
  history.replaceState(null, "", `#${id ? new URLSearchParams({ vehicle: id }) : "vehicle"}`);
  if (!vehicle) {
    $("make").value = "";
    populate($("model"), [], "Select model");
    populate($("year"), [], "Select year");
  }
  renderSummary();
}

function createResultCard(product) {
  const card = ProductCards.create(product);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "action-button wishlist-toggle";
  button.dataset.productId = product.id;
  button.dataset.productName = product.name;
  button.addEventListener("click", () => {
    const status = $("wishlist-status");
    try {
      const vehicle = currentVehicle();
      if (!vehicle) throw new Error("Select a vehicle before updating its wishlist.");
      const saved = savedVehicles.find(item => VehicleStorage.matches(item, vehicle));
      const removing = button.getAttribute("aria-pressed") === "true";
      if (removing && !saved) throw new Error("This vehicle is no longer saved in this browser.");
      updateSavedVehicles(removing
        ? VehicleStorage.removeWishlist(saved.id, product.id)
        : VehicleStorage.addWishlist(vehicle, product));
      status.classList.remove("error");
      status.textContent = removing
        ? `Removed from your ${VehicleStorage.label(vehicle)} wishlist.`
        : `Added to your ${VehicleStorage.label(vehicle)} wishlist. Vehicle saved in Your vehicles.`;
    } catch (error) {
      console.error("Could not update wishlist:", error);
      status.classList.add("error");
      status.textContent = "Your wishlist could not be updated. Browser storage may be full or unavailable. No changes were saved.";
    }
  });
  const compare = document.createElement("button");
  compare.type = "button";
  compare.className = "action-button secondary-button compare-toggle";
  compare.dataset.productId = product.id;
  compare.dataset.productName = product.name;
  compare.addEventListener("click", () => toggleCompare(product));
  card.querySelector(".result-actions").append(button, compare);
  return card;
}

const MAX_COMPARE = 3;
let compareItems = [];
let compareKey = "";

function updateCompareUI() {
  const ids = new Set(compareItems.map(product => product.id));
  document.querySelectorAll(".compare-toggle").forEach(button => {
    const selected = ids.has(button.dataset.productId);
    button.textContent = selected ? "Comparing" : "Compare";
    button.setAttribute("aria-pressed", String(selected));
    button.setAttribute("aria-label", `Compare ${button.dataset.productName}`);
    button.disabled = !selected && compareItems.length >= MAX_COMPARE;
    button.closest(".result-card")?.classList.toggle("comparing", selected);
  });
  $("compare-tray").hidden = compareItems.length === 0;
  $("compare-open").disabled = compareItems.length < 2;
  $("compare-count").textContent = compareItems.length < 2
    ? `${compareItems.length} selected · pick at least 2 to compare`
    : `${compareItems.length} of ${MAX_COMPARE} selected to compare`;
}

function toggleCompare(product) {
  compareItems = compareItems.some(item => item.id === product.id)
    ? compareItems.filter(item => item.id !== product.id)
    : compareItems.length < MAX_COMPARE ? [...compareItems, product] : compareItems;
  updateCompareUI();
}

function clearCompare() {
  compareItems = [];
  updateCompareUI();
}

function openCompare() {
  if (compareItems.length < 2) return;
  const table = $("compare-table");
  table.replaceChildren();
  const minPrice = Math.min(...compareItems.map(product => product.priceCents));
  const maxStars = Math.max(...compareItems.map(product => product.stars));
  const maxReviews = Math.max(...compareItems.map(product => product.reviewCount));
  const head = table.createTHead().insertRow();
  const corner = document.createElement("td");
  head.append(corner);
  compareItems.forEach(product => {
    const th = document.createElement("th");
    th.scope = "col";
    const image = document.createElement("img");
    image.src = product.imageUrl;
    image.alt = "";
    image.width = 64;
    image.height = 64;
    const name = document.createElement("div");
    name.textContent = product.name;
    th.append(image, name);
    head.append(th);
  });
  const body = table.createTBody();
  const rows = [
    ["Price", product => ProductCards.formatPrice(product.priceCents), product => product.priceCents === minPrice],
    ["Rating", product => {
      const cell = document.createElement("span");
      cell.className = "result-rating";
      cell.append(ProductCards.stars(product.stars), document.createTextNode(product.stars.toFixed(1)));
      return cell;
    }, product => product.stars === maxStars],
    ["Reviews", product => product.reviewCount.toLocaleString("en-US"), product => product.reviewCount === maxReviews],
    ["Priority", product => product.priority],
    ["Part", product => `${product.category} / ${product.subcategory}`],
    ["Description", product => product.description]
  ];
  rows.forEach(([label, value, best]) => {
    const row = body.insertRow();
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = label;
    row.append(th);
    compareItems.forEach(product => {
      const cell = row.insertCell();
      cell.dataset.label = label;
      cell.append(value(product));
      if (best && best(product)) {
        cell.classList.add("best");
        const tag = document.createElement("span");
        tag.className = "visually-hidden";
        tag.textContent = " (best)";
        cell.append(tag);
      }
    });
  });
  $("compare-dialog").showModal();
  $("compare-close").focus();
}

function renderResults() {
  const status = $("results-status");
  const list = $("results-list");
  status.classList.remove("error");
  $("products-retry").hidden = true;
  list.replaceChildren();
  const key = [$("results-vehicle").textContent, selectedCategory, selectedPart].join("|");
  if (key !== compareKey) {
    compareKey = key;
    compareItems = [];
  }
  updateCompareUI();

  if ($("summary").hidden) {
    status.textContent = "Select a vehicle and part to see products.";
    return;
  }
  if (!selectedPart) {
    status.textContent = selectedCategory
      ? `Choose a part from ${selectedCategory} to see products.`
      : "Choose a category and part to see products.";
    return;
  }
  if (sampleProductsError) {
    status.classList.add("error");
    status.textContent = "Products could not be loaded. Please try again.";
    $("products-retry").hidden = false;
    return;
  }
  if (sampleProductsLoading) {
    status.textContent = "Loading products…";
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
    status.textContent = `No products found for ${selectedPart} · ${preference}.`;
    return;
  }
  status.textContent = `${matches.length} product${matches.length === 1 ? "" : "s"} for ${selectedPart} · ${preference}.`;
  const cards = document.createDocumentFragment();
  matches.forEach(product => cards.append(createResultCard(product)));
  list.append(cards);
  updateWishlistButtons();
  updateCompareUI();
}

async function loadSampleProducts() {
  if (sampleProductsLoading) return;
  sampleProductsLoading = true;
  sampleProductsError = false;
  renderResults();
  try {
    const response = await fetch("./sample-products.json");
    if (!response.ok) throw new Error(`Product request failed (${response.status})`);
    const data = await response.json();
    if (data.schemaVersion !== 1 || data.isSample !== true || !Array.isArray(data.items) ||
        !data.items.every(ProductCards.isValid)) {
      throw new Error("The product database is invalid");
    }
    sampleProducts = data.items;
  } catch (error) {
    console.error("Could not load products:", error);
    sampleProducts = null;
    sampleProductsError = true;
  } finally {
    sampleProductsLoading = false;
    renderResults();
    if (pendingResultsScroll) scrollToSection("results");
  }
}

function renderCategories() {
  renderVehicleControls();
  $("wishlist-status").textContent = "";
  $("wishlist-status").classList.remove("error");
  const vehicleReady = !$("summary").hidden;
  const partReady = vehicleReady && Boolean(selectedPart);
  $("priority-filters").disabled = !partReady;
  $("priority-help").textContent = partReady
    ? "Choose a priority to filter the results."
    : "Select a part type to enable the filter.";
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
  selectedSavedVehicle = null;
  $("saved-vehicle").value = "";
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
  if (!$("saved-status").classList.contains("error")) $("saved-status").textContent = "";
  const vehicle = currentVehicle();
  if (!vehicle) {
    $("summary").hidden = true;
    renderCategories();
    return;
  }
  $("summary").textContent = `✓ ${VehicleStorage.label(vehicle)} — ${vehicle.engine || "Engine details unavailable"}`;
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
$("saved-vehicle").addEventListener("change", () => useSavedVehicle($("saved-vehicle").value));
$("saved-retry").addEventListener("click", refreshSavedVehicles);
$("save-vehicle").addEventListener("click", () => {
  try {
    const vehicle = currentVehicle();
    const vehicles = VehicleStorage.save(vehicle);
    updateSavedVehicles(vehicles);
    const saved = vehicles.find(item => VehicleStorage.matches(item, vehicle));
    if (saved) useSavedVehicle(saved.id);
    $("saved-status").classList.remove("error");
    $("saved-status").textContent = "Saved to Your vehicles in this browser.";
    $("saved-retry").hidden = true;
    $("saved-vehicle").focus({ preventScroll: true });
    scrollToSection("categories");
  } catch (error) {
    console.error("Could not save vehicle:", error);
    $("saved-status").classList.add("error");
    $("saved-status").textContent = "Your vehicle could not be saved. Browser storage may be full or unavailable. No changes were saved.";
  }
});
$("priority-filters").addEventListener("change", renderCategories);
$("products-retry").addEventListener("click", loadSampleProducts);
$("compare-open").addEventListener("click", openCompare);
$("compare-clear").addEventListener("click", clearCompare);
$("compare-close").addEventListener("click", () => $("compare-dialog").close());
$("compare-dialog").addEventListener("click", event => {
  const box = $("compare-dialog").getBoundingClientRect();
  const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
  if (event.target === $("compare-dialog") && outside) $("compare-dialog").close();
});
$("compare-dialog").addEventListener("close", () => $("compare-open").focus({ preventScroll: true }));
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
  $("catalog-status").hidden = false;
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
    $("catalog-status").textContent = "";
    $("catalog-status").hidden = true;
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
window.addEventListener("storage", event => {
  if (event.key === VehicleStorage.key || event.key === null) refreshSavedVehicles();
});
window.addEventListener("pageshow", event => {
  if (event.persisted) refreshSavedVehicles();
});
const savedVehiclesReady = refreshSavedVehicles();
loadCatalog();
const requestedVehicle = new URLSearchParams(location.hash.slice(1)).get("vehicle");
if (requestedVehicle && savedVehiclesReady) {
  useSavedVehicle(requestedVehicle);
  $("vehicle").scrollIntoView();
}
