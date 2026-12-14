(() => {
  const page = document.querySelector("[data-collection-page]");
  const modal = document.querySelector("[data-collection-modal]");
  const dataNode = document.querySelector("#collection-items-data");

  if (!page || !modal || !dataNode) {
    return;
  }

  const baseUrl = page.dataset.collectionBaseUrl;
  const initialItemId = page.dataset.initialItemId;
  const collectionTitle = page.dataset.collectionTitle;
  const params = new URLSearchParams(window.location.search);
  params.set("lang", document.documentElement.lang);
  const suffix = `?${params}`;
  const itemUrl = (id) => `${baseUrl}${id ? '/' + encodeURIComponent(id) : ''}${suffix}`;
  const updateMetadata = (item) => {
    document.title = item ? `${item.title} | ${collectionTitle}` : `${collectionTitle} | Collections`;
    const canonical = new URL(itemUrl(item?.id), location.origin);
    canonical.search = new URLSearchParams({ lang: document.documentElement.lang });
    const url = canonical.href;
    document.querySelector('link[rel="canonical"]').href = url;
    document.querySelector('meta[property="og:url"]').content = url;
    for (const selector of ['meta[property="og:title"]', 'meta[name="twitter:title"]']) document.querySelector(selector).content = document.title;
    document.querySelectorAll('link[rel="alternate"]').forEach((link) => { link.href = url; });
  };

  let items = [];
  try {
    items = JSON.parse(dataNode.textContent || "[]");
  } catch (error) {
    console.error("Failed to parse collection item data", error);
    return;
  }

  const itemMap = new Map(items.map((item) => [item.id, item]));
  const titleNode = document.getElementById("collection-modal-title");
  const galleryNode = modal.querySelector("[data-collection-gallery]");
  const fieldsNode = modal.querySelector("[data-collection-fields]");
  const closeButtons = modal.querySelectorAll("[data-collection-close]");
  const viewer = document.querySelector("[data-gallery-viewer]");
  const viewerClose = viewer?.querySelector("button[data-gallery-close]");
  const initialPath = window.location.pathname.replace(/\/$/, "");

  let isOpen = false;
  let isNavigatingHistory = false;

  const renderGallery = (gallery, title, thumbs = [], responsive = []) => {
    galleryNode.innerHTML = "";
    if (!gallery?.length) {
      galleryNode.hidden = true;
      return;
    }

    gallery.forEach((src, index) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "gallery__item";
      item.dataset.full = src;
      const attrs = responsive[index] || {};
      item.dataset.fullSrcset = attrs.srcset || "";

      const image = document.createElement("img");
      image.loading = "lazy";
      for (const [name, value] of Object.entries(attrs)) image.setAttribute(name, value);
      image.src = thumbs[index] || src;
      image.alt = `${title} photo ${index + 1}`;
      image.decoding = "async";

      item.appendChild(image);
      galleryNode.appendChild(item);
    });

    galleryNode.hidden = false;
  };

  const renderFields = (fields) => {
    fieldsNode.innerHTML = "";
    if (!fields || !fields.length) {
      fieldsNode.hidden = true;
      return;
    }

    fields.forEach((field) => {
      const row = document.createElement("div");
      row.className = "collection-fields__row";

      const dt = document.createElement("dt");
      dt.textContent = field.label;

      const dd = document.createElement("dd");
      dd.textContent = field.value;

      row.append(dt, dd);
      fieldsNode.appendChild(row);
    });

    fieldsNode.hidden = false;
  };

  const renderItem = (item) => {
    titleNode.textContent = item.title || "";
    const gallery = item.gallery && item.gallery.length ? item.gallery : (item.image_path ? [item.image_path] : []);
    renderGallery(gallery, item.title || "", item.thumbnails || [], item.responsive || []);
    renderFields(item.fields || []);
  };

  const openModal = (itemId, pushHistory = true) => {
    const item = itemMap.get(itemId);
    if (!item) {
      return;
    }

    renderItem(item);
    modal.hidden = false;
    window.siteDialogs.open(modal);
    updateMetadata(item);
    requestAnimationFrame(() => {
      if (isOpen) modal.dataset.open = "true";
    });

    isOpen = true;

    if (pushHistory) {
      window.history.pushState({ collectionModal: true, itemId }, "", itemUrl(itemId));
    }
  };

  const closeModal = (updateHistory = true) => {
    if (!isOpen) {
      return;
    }

    modal.dataset.open = "false";

    isOpen = false;
    if (viewer && !viewer.hidden) viewerClose?.click();
    window.siteDialogs.close(modal);
    updateMetadata(null);

    window.setTimeout(() => {
      if (!isOpen) {
        modal.hidden = true;
      }
    }, 220);

    if (updateHistory && window.location.pathname !== baseUrl) {
      if (window.history.state && window.history.state.collectionModal) {
        isNavigatingHistory = true;
        window.history.back();
      } else if (initialPath !== baseUrl) {
        window.history.replaceState({}, "", itemUrl());
      } else {
        window.history.pushState({}, "", itemUrl());
      }
    }
  };

  document.querySelectorAll("[data-collection-item-trigger]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openModal(link.dataset.itemId);
    });
  });

  closeButtons.forEach((button) => {
    button.addEventListener("click", () => closeModal());
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && (!viewer || viewer.hidden)) {
      closeModal();
    }
  });

  window.addEventListener("popstate", () => {
    if (isNavigatingHistory) {
      isNavigatingHistory = false;
    }

    const currentPath = window.location.pathname.replace(/\/$/, "");
    const basePath = baseUrl.replace(/\/$/, "");

    if (currentPath === basePath) {
      closeModal(false);
      return;
    }

    const itemId = currentPath.startsWith(`${basePath}/`)
      ? currentPath.slice(basePath.length + 1)
      : "";

    if (itemId && itemMap.has(itemId)) {
      openModal(itemId, false);
    } else {
      closeModal(false);
    }
  });

  if (initialItemId && itemMap.has(initialItemId)) {
    openModal(initialItemId, false);
  }
})();
