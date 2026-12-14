(() => {
  const article = document.querySelector("[data-article]");
  const toc = document.querySelector("[data-article-toc]");
  const tocList = document.querySelector("[data-article-toc-list]");
  const prose = document.querySelector("[data-article-prose]");
  const tocToggle = document.querySelector("[data-article-toc-toggle]");
  const tocOverlay = document.querySelector("[data-article-toc-overlay]");
  const tocClose = document.querySelector("[data-article-toc-close]");

  if (!article || !toc || !tocList || !prose) {
    return;
  }

  const headings = Array.from(prose.querySelectorAll("h2, h3"));
  if (!headings.length) {
    return;
  }

  const slugify = (text) =>
    text
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}\s-]/gu, "")
      .replace(/\s+/g, "-");

  const linksById = new Map();

  let activeId = "";
  let isTicking = false;
  const mobileMq = window.matchMedia("(max-width: 900px)");

  const isMobile = () => mobileMq.matches;
  mobileMq.addEventListener("change", () => closeMobileToc());

  const closeMobileToc = () => {
    if (!toc) {
      return;
    }
    toc.dataset.open = "false";
    window.siteDialogs.close(toc);
    if (tocOverlay) {
      tocOverlay.dataset.open = "false";
      tocOverlay.hidden = true;
    }
  };

  const openMobileToc = () => {
    if (!toc) {
      return;
    }
    toc.dataset.open = "true";
    if (tocOverlay) {
      tocOverlay.hidden = false;
      tocOverlay.dataset.open = "true";
    }
    window.siteDialogs.open(toc);
  };

  const setActive = (id) => {
    if (!id || id === activeId) {
      return;
    }
    if (activeId && linksById.has(activeId)) {
      const previous = linksById.get(activeId);
      previous.classList.remove("article-toc__link--active");
      previous.removeAttribute("aria-current");
    }
    if (linksById.has(id)) {
      const current = linksById.get(id);
      current.classList.add("article-toc__link--active");
      current.setAttribute("aria-current", "location");
      activeId = id;
    }
  };

  headings.forEach((heading, index) => {
    if (!heading.id) {
      const base = slugify(heading.textContent || "") || `section-${index + 1}`;
      let candidate = base;
      let suffix = 2;
      while (document.getElementById(candidate)) {
        candidate = `${base}-${suffix}`;
        suffix += 1;
      }
      heading.id = candidate;
    }

    const item = document.createElement("li");
    item.className = `article-toc__item article-toc__item--level-${heading.tagName.slice(1)}`;

    const link = document.createElement("a");
    link.className = "article-toc__link";
    link.href = `#${heading.id}`;
    link.textContent = (heading.textContent || "").trim();
    link.dataset.targetId = heading.id;
    link.setAttribute("aria-label", link.textContent);

    const preview = document.createElement("div");
    preview.className = "article-toc__preview";
    preview.setAttribute("aria-hidden", "true");
    const previewTitle = document.createElement("strong");
    previewTitle.className = "article-toc__preview-title";
    previewTitle.textContent = link.textContent;
    preview.appendChild(previewTitle);

    link.addEventListener("click", (event) => {
      event.preventDefault();
      setActive(heading.id);

      const target = document.getElementById(heading.id);
      if (!target) {
        return;
      }

      const topOffset = 72;
      const top = target.getBoundingClientRect().top + window.scrollY - topOffset;
      window.scrollTo({ top, behavior: "smooth" });
      history.replaceState(null, "", `#${heading.id}`);
      if (isMobile()) {
        closeMobileToc();
      }
    });

    item.appendChild(link);
    item.appendChild(preview);
    tocList.appendChild(item);
    linksById.set(heading.id, link);
  });

  toc.hidden = false;
  if (tocToggle) {
    tocToggle.hidden = false;
  }

  const findActiveId = () => {
    const scrollRoot = document.scrollingElement;
    if (window.scrollY > 0 && scrollRoot.scrollHeight - scrollRoot.clientHeight - window.scrollY <= 1) {
      return headings[headings.length - 1].id;
    }

    const readingLine = 84;
    let current = headings[0].id;
    for (const heading of headings) {
      if (heading.getBoundingClientRect().top > readingLine) {
        break;
      }
      current = heading.id;
    }
    return current;
  };

  const scheduleUpdate = () => {
    if (isTicking) {
      return;
    }
    isTicking = true;
    window.requestAnimationFrame(() => {
      isTicking = false;
      setActive(findActiveId());
    });
  };

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
  window.addEventListener("hashchange", scheduleUpdate);
  window.addEventListener("pageshow", scheduleUpdate);

  if (tocToggle) {
    tocToggle.addEventListener("click", openMobileToc);
  }
  if (tocClose) {
    tocClose.addEventListener("click", closeMobileToc);
  }
  if (tocOverlay) {
    tocOverlay.addEventListener("click", closeMobileToc);
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMobileToc();
    }
  });

  const hash = window.location.hash.slice(1);
  if (hash && linksById.has(hash)) {
    setActive(hash);
  } else {
    setActive(findActiveId());
  }
})();
