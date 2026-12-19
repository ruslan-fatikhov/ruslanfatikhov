(() => {
  const container = document.querySelector("[data-city-detail-map]");
  if (!container) {
    return;
  }

  const { lat, lng } = container.dataset;
  const center = [Number(lng), Number(lat)];
  if (!lat || !lng || !center.every(Number.isFinite)) {
    return;
  }

  const infoButton = document.querySelector("[data-city-map-info]");
  const infoToast = document.querySelector("[data-city-map-info-toast]");
  const mobile = window.matchMedia("(max-width: 900px)");
  const attribution = () => container.querySelector(".maplibregl-ctrl-attrib-inner");

  const closeInfo = () => {
    infoToast.hidden = true;
    infoButton.setAttribute("aria-expanded", "false");
  };

  infoButton.addEventListener("click", () => {
    if (!infoToast.hidden) {
      closeInfo();
      return;
    }
    const content = attribution();
    if (!content?.hasChildNodes()) {
      return;
    }
    infoToast.replaceChildren(...Array.from(content.childNodes, (node) => node.cloneNode(true)));
    infoToast.hidden = false;
    infoButton.setAttribute("aria-expanded", "true");
  });

  infoButton.parentElement.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !infoToast.hidden) {
      closeInfo();
      infoButton.focus();
    }
  });

  mobile.addEventListener("change", () => {
    if (!mobile.matches) closeInfo();
  });

  window.OpenFreeMap.create(container, {
    center,
    zoom: 11,
    interactive: false,
    navigationControl: false,
  }).then((map) => {
    map.once("load", () => {
      const marker = document.createElement("span");
      marker.className = "city__map-pin";
      marker.setAttribute("aria-hidden", "true");
      new maplibregl.Marker({ element: marker }).setLngLat(center).addTo(map);
      if (attribution()?.hasChildNodes()) infoButton.hidden = false;
    });
  }).catch(() => {
    container.replaceChildren();
  });
})();
