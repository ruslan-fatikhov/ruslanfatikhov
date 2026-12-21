(() => {
  const container = document.getElementById("mountains-map");
  const stats = document.querySelector("[data-mountains-stats]");
  const peaksList = document.querySelector("[data-mountains-peaks]");
  const emptyState = document.querySelector("[data-mountains-empty]");
  const panel = document.querySelector("[data-mountains-panel]");
  const mapPanel = document.querySelector("[data-mountains-map]");
  document.querySelectorAll("[data-mountains-tab]").forEach((tab) => tab.addEventListener("click", () => {
    const isList = tab.dataset.mountainsTab === "list";
    applyTab(isList ? "list" : "map");
  }));
  const peakSheet = document.querySelector("[data-peak-sheet]");
  const peakSheetContent = document.querySelector("[data-peak-sheet-content]");
  const peakSheetTitle = document.querySelector("#peak-sheet-title");
  const peakSheetMeta = document.querySelector("[data-peak-sheet-meta]");
  const closePeakSheet = () => {
    if (!peakSheet || peakSheet.hidden) return;
    peakSheet.dataset.open = "false";
    window.siteDialogs?.close(peakSheet);
    window.setTimeout(() => { if (peakSheet.dataset.open === "false") peakSheet.hidden = true; }, 240);
  };
  peakSheet?.querySelectorAll("[data-peak-sheet-close]").forEach((button) => button.addEventListener("click", closePeakSheet));
  if (!container || !window.OpenFreeMap || !window.MountainsData) {
    return;
  }

  let map;
  const desktopOffset = () => window.innerWidth > 900 ? [Math.round(window.innerWidth * 0.15), 0] : [0, 0];

  const applyTab = (tab) => {
    if (panel) panel.dataset.active = tab === "list" ? "true" : "false";
    if (mapPanel) mapPanel.dataset.active = tab === "map" ? "true" : "false";
    document.querySelectorAll("[data-mountains-tab]").forEach((item) => {
      item.dataset.active = item.dataset.mountainsTab === tab ? "true" : "false";
      item.setAttribute("aria-selected", item.dataset.mountainsTab === tab ? "true" : "false");
    });
    localStorage.setItem("citiesTab", tab);
    if (tab === "map" && map) map.resize();
  };

  applyTab(localStorage.getItem("citiesTab") || "list");

  function renderSidebar(data) {
    const peaks = data.peaks || [];
    if (stats) {
      stats.replaceChildren();
      const peaksStat = document.createElement("span");
      peaksStat.textContent = window.siteTranslations.labels.peaks.replace("{count}", peaks.length);
      stats.append(peaksStat);
    }
    if (emptyState) {
      emptyState.hidden = peaks.length > 0;
    }
    if (!peaksList) {
      return;
    }
    peaksList.replaceChildren();
    peaks.filter((peak) => peak.isSummited).forEach((peak) => {
      const card = document.createElement("a");
      card.className = "city_list_cell";
      card.href = `/mountains/almaty?peak=${encodeURIComponent(peak.id)}`;
      card.dataset.cityCard = "";
      card.dataset.lat = peak.latitude;
      card.dataset.lng = peak.longitude;
      card.dataset.name = peak.name;
      card.innerHTML = `<div class="city_cell_body"><div class="card__title">${escapeHtml(peak.name)}</div></div>`;
      const openPeak = (event) => {
        event?.preventDefault();
        const latitude = Number(peak.latitude);
        const longitude = Number(peak.longitude);
        if (map && Number.isFinite(latitude) && Number.isFinite(longitude)) {
          map.flyTo({ center: [longitude, latitude], zoom: 13, offset: desktopOffset(), essential: true });
        }
        if (!peakSheet) return;
        peakSheetTitle.textContent = peak.name;
        peakSheetMeta.textContent = peak.elevation ? `${Math.round(peak.elevation)} м` : "";
        peakSheetContent.innerHTML = `${peak.image ? `<div class="card__media"><img src="${peak.image}" alt="${escapeHtml(peak.name)}"></div>` : ""}${peak.summitedAt ? `<p>${escapeHtml(peak.summitedAt)}</p>` : ""}${peak.description ? `<p>${escapeHtml(peak.description)}</p>` : ""}`;
        peakSheet.hidden = false;
        window.siteDialogs?.open(peakSheet);
        requestAnimationFrame(() => {
          peakSheet.dataset.open = "true";
        });
      };
      card.addEventListener("click", openPeak);
      card._openPeak = openPeak;
      peaksList.appendChild(card);
    });
  }

  window.addEventListener("mountain-peak-click", (event) => {
    const peak = event.detail;
    const card = [...(peaksList?.querySelectorAll(".city_list_cell") || [])].find((item) => item.dataset.name === peak.name);
    card?._openPeak({ preventDefault() {} });
  });

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;", "'":"&#39;"}[char]));
  }

  async function start() {
    try {
      const data = await window.MountainsData.load();
      map = await window.OpenFreeMap.create(container, {
        center: [76.945, 43.2389],
        zoom: 10,
      });
      map.once("load", () => {
        const peaks = (data.peaks || []).filter((peak) => peak.isSummited && Number.isFinite(Number(peak.latitude)) && Number.isFinite(Number(peak.longitude)));
        window.MountainsPeaksLayer.update(map, peaks);
        renderSidebar({ ...data, peaks });
        if (peaks.length) {
          const bounds = new maplibregl.LngLatBounds();
          peaks.forEach((peak) => bounds.extend([Number(peak.longitude), Number(peak.latitude)]));
          map.fitBounds(bounds, { padding: { top: 96, right: 96, bottom: 96, left: window.innerWidth > 900 ? Math.round(window.innerWidth * 0.3) : 96 }, maxZoom: 12, duration: 0 });
        }
      });
      window.addEventListener("beforeunload", () => {
        window.MountainsPeaksLayer.destroy();
      });
    } catch (error) {
      container.replaceChildren();
      const message = document.createElement("div");
      message.className = "cities__map-empty";
      message.setAttribute("role", "status");
      message.textContent = window.siteTranslations.errors.map_failed;
      container.appendChild(message);
    }
  }

  start();
})();
