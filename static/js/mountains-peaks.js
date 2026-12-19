window.MountainsPeaksLayer = (() => {
  let markers = [];

  function popupHtml(peak) {
    const elevation = peak.elevation === null || peak.elevation === undefined ? "" : `<p>${Math.round(peak.elevation)} ${window.siteTranslations.labels.elevation_unit}</p>`;
    const date = peak.summitedAt ? `<p>${peak.summitedAt}</p>` : "";
    return `<div><h2>${escapeHtml(peak.name)}</h2>${elevation}${date}</div>`;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;",
    }[char]));
  }

  function update(map, peaks) {
    markers.forEach((marker) => marker.remove());
    markers = [];
    peaks.filter((peak) => peak.isSummited).forEach((peak) => {
      const lat = Number(peak.latitude);
      const lng = Number(peak.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return;
      }
      const element = document.createElement("button");
      element.type = "button";
      element.className = "map-pin map-pin--mountain";
      element.setAttribute("aria-label", peak.name);
      element.dataset.label = peak.name;
      const label = document.createElement("span");
      label.className = "map-pin__label";
      label.textContent = peak.name;
      element.appendChild(label);
      const popup = new maplibregl.Popup({ offset: 18 }).setHTML(popupHtml(peak));
      const marker = new maplibregl.Marker({ element }).setLngLat([lng, lat]).setPopup(popup).addTo(map);
      element.addEventListener("click", () => window.dispatchEvent(new CustomEvent("mountain-peak-click", { detail: peak })));
      element.addEventListener("click", () => markers.forEach((item) => { item.getElement().style.opacity = item.getElement() === element ? "1" : "0.2"; }));
      markers.push(marker);
    });
  }

  function destroy() {
    markers.forEach((marker) => marker.remove());
    markers = [];
  }

  return { update, destroy };
})();
