const VehicleStorage = (() => {
  const key = "turbo-search:your-vehicles:v1";
  const hasText = value => typeof value === "string" && value.trim().length > 0;
  const normalize = value => value.trim().replace(/\s+/g, " ").toLowerCase();
  const identity = vehicle => JSON.stringify(
    [vehicle.year, vehicle.make, vehicle.model, vehicle.engine, vehicle.trim].map(normalize)
  );
  const matches = (first, second) => identity(first) === identity(second);
  const label = vehicle => [vehicle.year, vehicle.make, vehicle.model, vehicle.trim].filter(Boolean).join(" ");

  function validSelection(vehicle) {
    return vehicle && hasText(vehicle.make) && hasText(vehicle.model) &&
      typeof vehicle.year === "string" && /^\d{4}$/.test(vehicle.year) &&
      typeof vehicle.engine === "string" && typeof vehicle.trim === "string";
  }

  function read() {
    const raw = localStorage.getItem(key);
    if (raw === null) return [];
    const data = JSON.parse(raw);
    if (!data || data.version !== 1 || !Array.isArray(data.vehicles) ||
        !data.vehicles.every(vehicle => validSelection(vehicle) && hasText(vehicle.id) &&
          Array.isArray(vehicle.wishlist) && vehicle.wishlist.every(ProductCards.isValid) &&
          new Set(vehicle.wishlist.map(product => product.id)).size === vehicle.wishlist.length) ||
        new Set(data.vehicles.map(vehicle => vehicle.id)).size !== data.vehicles.length ||
        new Set(data.vehicles.map(identity)).size !== data.vehicles.length) {
      throw new Error("Saved vehicle data is invalid or uses an unsupported format.");
    }
    return data.vehicles;
  }

  function createVehicle(selection) {
    if (!validSelection(selection)) throw new Error("Select a complete vehicle before saving.");
    return {
      id: crypto.randomUUID(),
      make: selection.make.trim(),
      model: selection.model.trim(),
      year: selection.year,
      engine: selection.engine.trim(),
      trim: selection.trim.trim().replace(/\s+/g, " "),
      wishlist: []
    };
  }

  function write(vehicles) {
    localStorage.setItem(key, JSON.stringify({ version: 1, vehicles }));
    return vehicles;
  }

  function save(selection) {
    if (!validSelection(selection)) throw new Error("Select a complete vehicle before saving.");
    const vehicles = read();
    if (!vehicles.some(vehicle => matches(vehicle, selection))) {
      vehicles.push(createVehicle(selection));
      write(vehicles);
    }
    return vehicles;
  }

  function addWishlist(selection, product) {
    if (!validSelection(selection) || !ProductCards.isValid(product)) {
      throw new Error("A complete vehicle and valid product are required for a wishlist.");
    }
    const vehicles = read();
    let vehicle = vehicles.find(item => matches(item, selection));
    if (!vehicle) {
      vehicle = createVehicle(selection);
      vehicles.push(vehicle);
    }
    if (!vehicle.wishlist.some(item => item.id === product.id)) {
      vehicle.wishlist.push({ ...product });
      write(vehicles);
    }
    return vehicles;
  }

  function removeWishlist(vehicleId, productId) {
    const vehicles = read();
    const vehicle = vehicles.find(item => item.id === vehicleId);
    if (!vehicle) throw new Error("This vehicle is no longer saved in this browser.");
    vehicle.wishlist = vehicle.wishlist.filter(product => product.id !== productId);
    return write(vehicles);
  }

  return { key, read, save, addWishlist, removeWishlist, matches, label };
})();
