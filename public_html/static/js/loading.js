(() => {
  const trackImage = (image) => {
    const hasSource = image.getAttribute("src") || image.getAttribute("srcset");
    image.toggleAttribute("data-image-loading", Boolean(hasSource && !image.complete));
  };

  const finishImage = (event) => {
    if (event.target instanceof HTMLImageElement) {
      event.target.removeAttribute("data-image-loading");
    }
  };

  document.addEventListener("load", finishImage, true);
  document.addEventListener("error", finishImage, true);
  Array.from(document.images).forEach(trackImage);

  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === "attributes") {
        if (mutation.target instanceof HTMLImageElement) {
          trackImage(mutation.target);
        }
        continue;
      }
      for (const node of mutation.addedNodes) {
        if (node instanceof HTMLImageElement) {
          trackImage(node);
        } else if (node instanceof Element) {
          node.querySelectorAll("img").forEach(trackImage);
        }
      }
    }
  }).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["src", "srcset"],
  });

  document.documentElement.removeAttribute("data-page-loading");
})();
