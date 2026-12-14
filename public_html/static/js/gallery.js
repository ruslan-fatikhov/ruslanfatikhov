(() => {
  const viewer = document.querySelector("[data-gallery-viewer]");
  const image = document.querySelector("[data-gallery-image]");
  const strip = viewer?.querySelector("[data-gallery-thumbnails]");
  const download = document.querySelector("[data-gallery-download]");
  const closeButtons = document.querySelectorAll("[data-gallery-close]");
  const nextButton = document.querySelector("[data-gallery-next]");
  const prevButton = document.querySelector("[data-gallery-prev]");

  if (!viewer || !image) {
    return;
  }

  const articleImages = Array.from(
    document.querySelectorAll("[data-article] .article__prose img")
  ).filter((img) => !img.closest("[data-vimeo]"));
  articleImages.forEach((img) => {
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', window.siteTranslations.labels.open_image.replace("{name}", img.alt || window.siteTranslations.labels.photo));
    if (!img.dataset.full) {
      img.dataset.full = img.getAttribute("src") || img.currentSrc;
    }
  });

  let items = [];
  let current = 0;
  let thumbnails = [];
  let selection = 0;
  let photoAnimation;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const setPhotoSource = (photo, item) => {
    const srcset = item.dataset.fullSrcset || (item.matches("img") ? item.srcset : "");
    if (srcset) {
      photo.sizes = "100vw";
      photo.srcset = srcset;
    } else {
      photo.removeAttribute("srcset");
      photo.removeAttribute("sizes");
    }
    photo.src = item.dataset.full;
  };

  const preload = (index) => {
    if (index < 0 || index >= items.length) {
      return;
    }
    setPhotoSource(new Image(), items[index]);
  };

  const centerThumbnail = (animate = false) => {
    const active = thumbnails[current];
    if (!active || viewer.hidden) {
      return;
    }
    const frame = strip.getBoundingClientRect();
    const thumb = active.getBoundingClientRect();
    const left = strip.scrollLeft + thumb.left + thumb.width / 2 - (frame.left + frame.width / 2);
    strip.scrollTo({ left, behavior: animate ? "smooth" : "instant" });
  };

  const renderThumbnails = () => {
    if (!strip) {
      return;
    }
    thumbnails = items.map((item, index) => {
      const preview = item.matches("img") ? item : item.querySelector("img");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "gallery-viewer__thumbnail";
      const label = `${index + 1} / ${items.length}`;
      button.setAttribute("aria-label", window.siteTranslations.labels.open_image.replace("{name}", label));
      button.addEventListener("click", () => show(index));

      const thumbnail = document.createElement("img");
      thumbnail.alt = "";
      thumbnail.loading = "lazy";
      thumbnail.decoding = "async";
      if (preview?.srcset) {
        thumbnail.sizes = "44px";
        thumbnail.srcset = preview.srcset;
      }
      thumbnail.src = preview?.currentSrc || preview?.getAttribute("src") || item.dataset.full;
      button.appendChild(thumbnail);
      return button;
    });
    strip.replaceChildren(...thumbnails);
  };

  const show = (index) => {
    if (!items.length) {
      return;
    }
    const animate = !viewer.hidden && current !== index && !reduceMotion.matches;
    const selected = ++selection;
    photoAnimation?.cancel();
    thumbnails[current]?.removeAttribute("aria-current");
    current = index;
    thumbnails[current]?.setAttribute("aria-current", "true");
    const src = items[index].dataset.full;
    setPhotoSource(image, items[index]);
    if (download) {
      download.href = src;
    }
    viewer.hidden = false;
    window.siteDialogs.open(viewer);
    centerThumbnail(animate);

    if (animate) {
      image.decode().then(() => {
        if (selected !== selection || viewer.hidden || reduceMotion.matches) {
          return;
        }
        photoAnimation = image.animate(
          [{ opacity: 0.55, transform: "scale(0.99)" }, { opacity: 1, transform: "scale(1)" }],
          { duration: 200, easing: "ease-out" }
        );
      }).catch(() => {});
    }

    preload(index - 1);
    preload(index + 1);
  };

  const close = () => {
    selection += 1;
    photoAnimation?.cancel();
    viewer.hidden = true;
    window.siteDialogs.close(viewer);
  };

  const next = () => {
    const nextIndex = (current + 1) % items.length;
    show(nextIndex);
  };

  const prev = () => {
    const prevIndex = (current - 1 + items.length) % items.length;
    show(prevIndex);
  };

  const openFromItem = (item) => {
    const gallery = item.closest("[data-gallery]");
    items = gallery
      ? Array.from(gallery.querySelectorAll("[data-full]"))
      : articleImages;
    const index = items.indexOf(item);
    if (index >= 0) {
      renderThumbnails();
      show(index);
    }
  };

  document.addEventListener("click", (event) => {
    const item = event.target.closest("[data-full]");
    if (!item || item.closest("[data-article] .article__prose")) {
      return;
    }
    event.preventDefault();
    openFromItem(item);
  });

  articleImages.forEach((img) => {
    img.addEventListener("click", () => openFromItem(img));
    img.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openFromItem(img);
      }
    });
  });

  closeButtons.forEach((button) => button.addEventListener("click", close));
  if (nextButton) {
    nextButton.addEventListener("click", next);
  }
  if (prevButton) {
    prevButton.addEventListener("click", prev);
  }

  window.addEventListener("resize", () => centerThumbnail());

  document.addEventListener("keydown", (event) => {
    if (viewer.hidden) {
      return;
    }
    if (event.key === "Escape") {
      close();
    }
    if (event.key === "ArrowRight") {
      next();
    }
    if (event.key === "ArrowLeft") {
      prev();
    }
  });
})();
