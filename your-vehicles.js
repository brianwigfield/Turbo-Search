const libraryStatus = document.getElementById("library-status");
const vehiclesList = document.getElementById("vehicles-list");

function renderVehicles(vehicles) {
  vehiclesList.replaceChildren();
  document.getElementById("empty-vehicles").hidden = vehicles.length > 0;
  document.getElementById("library-retry").hidden = true;
  libraryStatus.classList.remove("error");
  libraryStatus.textContent = "";

  vehicles.forEach(vehicle => {
    const section = document.createElement("section");
    section.className = "saved-vehicle-card";
    section.id = `vehicle-${vehicle.id}`;
    section.setAttribute("aria-labelledby", `heading-${vehicle.id}`);
    const heading = document.createElement("h2");
    heading.id = `heading-${vehicle.id}`;
    heading.textContent = VehicleStorage.label(vehicle);
    const engine = document.createElement("p");
    engine.className = "note vehicle-engine";
    engine.textContent = vehicle.engine || "Engine details unavailable";
    const browse = document.createElement("a");
    browse.className = "action-button secondary-button vehicle-browse";
    browse.href = `./#${new URLSearchParams({ vehicle: vehicle.id })}`;
    browse.textContent = "Find parts for this vehicle";
    const wishlistHeading = document.createElement("h3");
    wishlistHeading.className = "wishlist-heading";
    wishlistHeading.textContent = `Wishlist (${vehicle.wishlist.length})`;
    section.append(heading, engine, browse, wishlistHeading);

    if (!vehicle.wishlist.length) {
      const empty = document.createElement("p");
      empty.className = "note";
      empty.textContent = "No wishlist parts yet. Find parts for this vehicle to start your list.";
      section.append(empty);
    } else {
      const list = document.createElement("ul");
      list.className = "results-list wishlist-list";
      list.setAttribute("aria-label", `Wishlist for ${VehicleStorage.label(vehicle)}`);
      vehicle.wishlist.forEach(product => {
        const card = ProductCards.create(product);
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "action-button secondary-button wishlist-remove";
        remove.textContent = "Remove from wishlist";
        remove.setAttribute("aria-label", `Remove from wishlist: ${product.name}`);
        remove.addEventListener("click", () => {
          try {
            renderVehicles(VehicleStorage.removeWishlist(vehicle.id, product.id));
            libraryStatus.textContent = `Removed ${product.name} from your ${VehicleStorage.label(vehicle)} wishlist.`;
            const updated = document.getElementById(`vehicle-${vehicle.id}`);
            (updated.querySelector(".wishlist-remove") || updated.querySelector(".vehicle-browse")).focus({ preventScroll: true });
          } catch (error) {
            console.error("Could not remove wishlist item:", error);
            libraryStatus.classList.add("error");
            libraryStatus.textContent = "The item could not be removed. Browser storage may be full or unavailable. No changes were saved.";
          }
        });
        card.querySelector(".result-actions").append(remove);
        list.append(card);
      });
      section.append(list);
    }
    vehiclesList.append(section);
  });
}

function loadVehicles() {
  try {
    renderVehicles(VehicleStorage.read());
  } catch (error) {
    console.error("Could not load saved vehicles:", error);
    vehiclesList.replaceChildren();
    document.getElementById("empty-vehicles").hidden = true;
    document.getElementById("library-retry").hidden = false;
    libraryStatus.classList.add("error");
    libraryStatus.textContent = "Saved vehicles could not be loaded. Check browser storage permissions and retry. Existing saved data has not been changed.";
  }
}

document.getElementById("library-retry").addEventListener("click", loadVehicles);
window.addEventListener("storage", event => {
  if (event.key === VehicleStorage.key || event.key === null) loadVehicles();
});
window.addEventListener("pageshow", event => {
  if (event.persisted) loadVehicles();
});
loadVehicles();
