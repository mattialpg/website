const header = document.getElementById("header");
const footerPlaceholder = document.querySelector(".footer-placeholder");
const footerCta = document.querySelector(".footer-cta");
const footerCtaText = footerCta?.querySelector("span");

const contactOverlay = document.querySelector("[data-contact-overlay]");
const contactPanel = contactOverlay?.querySelector(".contact-panel");
const contactCloseButton = contactOverlay?.querySelector(".contact-close");
const contactForm = contactOverlay?.querySelector("[data-contact-form]");
const contactStatus = contactOverlay?.querySelector("[data-contact-status]");
let contactRestoreFocus = null;
let contactCloseTimer = null;

const getContactFocusableElements = () => [...contactPanel?.querySelectorAll(
  "button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled])"
) || []].filter((element) => element.offsetParent !== null);

const closeContactOverlay = () => {
  if (!contactOverlay || contactOverlay.hidden) return;

  contactOverlay.classList.remove("is-open");
  document.documentElement.classList.remove("is-contact-open");
  document.body.classList.remove("is-contact-open");
  window.clearTimeout(contactCloseTimer);
  contactCloseTimer = window.setTimeout(() => {
    contactOverlay.hidden = true;
    contactRestoreFocus?.focus();
    contactRestoreFocus = null;
  }, 220);
};

const openContactOverlay = (event) => {
  if (!contactOverlay) return;

  event.preventDefault();
  window.clearTimeout(contactCloseTimer);
  contactRestoreFocus = event.currentTarget;
  contactOverlay.hidden = false;
  document.documentElement.classList.add("is-contact-open");
  document.body.classList.add("is-contact-open");
  requestAnimationFrame(() => {
    contactOverlay.classList.add("is-open");
    window.setTimeout(() => contactCloseButton?.focus(), 50);
  });
};

document.querySelectorAll("[data-contact-open]").forEach((trigger) => {
  trigger.addEventListener("click", openContactOverlay);
});

contactOverlay?.addEventListener("click", (event) => {
  if (event.target.closest("[data-contact-close]")) closeContactOverlay();
});

document.addEventListener("keydown", (event) => {
  if (!contactOverlay || contactOverlay.hidden) return;

  if (event.key === "Escape") {
    event.preventDefault();
    closeContactOverlay();
    return;
  }

  if (event.key !== "Tab") return;

  const focusable = getContactFocusableElements();
  if (!focusable.length) return;

  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

contactForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!contactForm.reportValidity()) return;

  const formData = new FormData(contactForm);
  const subject = encodeURIComponent("Website enquiry");
  const body = encodeURIComponent(
    `Name: ${formData.get("name")}\nEmail: ${formData.get("email")}\n\n${formData.get("message")}`
  );

  if (contactStatus) contactStatus.textContent = "Opening your email client…";
  window.location.href = `mailto:hello@kypselelabs.com?subject=${subject}&body=${body}`;
});

const chapterNavItems = [...document.querySelectorAll(".chapter-nav-item")];
const sectionRevealConfig = {
  expertise: {
    contentSelector: ".section-body",
    itemSelector: ".expertise-item"
  },
  innovation: {
    contentSelector: ".innovation-layout",
    itemSelector: ".innovation-row, .innovation-visual"
  },
  projects: {
    contentSelector: ".section-body",
    itemSelector: ".projects-carousel"
  },
  approach: {
    contentSelector: ".section-body",
    itemSelector: ".approach-step"
  }
};

const sectionRevealDefaults = {
  titleStart: 0.25,
  titleEnd: 1,
  contentStart: 0.75,
  contentEnd: 1
};

const sectionRevealRecords = new Map();

Object.entries(sectionRevealConfig).forEach(([sectionId, config]) => {
  const section = document.getElementById(sectionId);
  const layout = section?.querySelector(".section-layout");
  const content = config.contentSelector
    ? section?.querySelector(config.contentSelector)
    : null;
  if (!layout || !content) return;

  content.classList.add("section-reveal-content");

  if (config.itemSelector) {
    content.querySelectorAll(config.itemSelector).forEach((item) => {
      item.classList.add("section-reveal-item");
    });
  }

  sectionRevealRecords.set(section, {
    section,
    layout,
    content,
    wasIntersecting: false,
    pendingNavigationReveal: false
  });
});

const chapterSections = ["home", "expertise", "projects", "approach", "innovation"]
  .map((id) => document.getElementById(id))
  .filter(Boolean);
const dampedScrollMedia = window.matchMedia("(prefers-reduced-motion: reduce)");
const mobileLayoutMedia = window.matchMedia("(max-width: 979px), (max-height: 599px)");
const desktopLayoutMedia = window.matchMedia("(min-width: 980px) and (min-height: 600px)");
let desktopViewportAnchor = null;
let restoringDesktopViewportAnchor = false;
let resizeAnchorFrame = null;
let wasDesktopLayout = desktopLayoutMedia.matches;

if ("scrollRestoration" in history) history.scrollRestoration = "manual";

let lenis = null;
let nativeScrollEnabled = false;
let scrollFrame = null;
let footerCtaFitFrame = null;
let navigationRequestToken = 0;
let navigationTargetSection = null;
let navigationCompletionTimer = null;

const clearNavigationIntermediateSections = () => {
  document.querySelectorAll(".is-navigation-intermediate").forEach((section) => {
    section.classList.remove("is-navigation-intermediate");
  });
};

const markNavigationIntermediateSections = (targetSection) => {
  clearNavigationIntermediateSections();
  if (!targetSection) return;

  const sourceIndex = chapterSections.findIndex((section) => {
    const rect = section.getBoundingClientRect();
    const center = window.innerHeight / 2;
    return rect.top <= center && rect.bottom >= center;
  });
  const targetIndex = chapterSections.indexOf(targetSection);
  if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return;

  const firstIntermediate = Math.min(sourceIndex, targetIndex) + 1;
  const lastIntermediate = Math.max(sourceIndex, targetIndex);
  chapterSections.slice(firstIntermediate, lastIntermediate).forEach((section) => {
    section.classList.add("is-navigation-intermediate");
  });
};

const setActiveChapter = (activeId) => {
  document.documentElement.classList.toggle("is-hero-active", activeId === "home");
  chapterNavItems.forEach((item) => {
    const isActive = item.dataset.chapter === activeId;
    item.classList.toggle("active", isActive);
    if (isActive) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });
};

const updateActiveChapter = () => {
  const viewportCenter = window.innerHeight / 2;
  const targets = [...chapterSections, footerPlaceholder].filter(Boolean);
  const activeTarget = targets.find((target) => {
    const rect = target.getBoundingClientRect();
    return rect.top <= viewportCenter && rect.bottom >= viewportCenter;
  });

  if (!activeTarget) return;

  if (
    desktopLayoutMedia.matches &&
    !restoringDesktopViewportAnchor &&
    chapterSections.includes(activeTarget)
  ) {
    const rect = activeTarget.getBoundingClientRect();
    desktopViewportAnchor = {
      id: activeTarget.id,
      progress: (viewportCenter - rect.top) / rect.height,
      scrollY: window.scrollY
    };
  }

  const activeId = activeTarget === footerPlaceholder ? "about" : activeTarget.id;
  setActiveChapter(activeId);

  if (
    !document.documentElement.classList.contains("is-navigation-scrolling") &&
    window.location.hash !== `#${activeId}`
  ) {
    history.replaceState(null, "", `#${activeId}`);
  }
};

const scrollToElement = (
  target,
  offset = 0,
  immediate = false,
  duration = null,
  onComplete = null
) => {
  if (!target) return;

  let targetTop = offset;
  let current = target;

  while (current) {
    targetTop += current.offsetTop;
    current = current.offsetParent;
  }

  targetTop = Math.max(0, targetTop);

  if (lenis) {
    lenis.resize?.();
    const distance = Math.abs(targetTop - window.scrollY);
    const profile = targetTop >= window.scrollY
      ? { speed: 1800, minimum: 0.25, maximum: 0.7 }
      : { speed: 300, minimum: 0.8, maximum: 1.8 };
    const navigationDuration = duration ?? Math.min(
      profile.maximum,
      Math.max(profile.minimum, distance / profile.speed)
    );
    lenis.scrollTo(targetTop, {
      immediate,
      ...(immediate ? {} : { duration: navigationDuration }),
      ...(onComplete ? { onComplete } : {})
    });
    return;
  }

  if (onComplete) {
    let completed = false;
    const complete = () => {
      if (completed) return;
      completed = true;
      window.removeEventListener("scrollend", complete);
      onComplete();
    };
    window.addEventListener("scrollend", complete, { once: true });
    window.setTimeout(complete, 1000);
  }

  window.scrollTo({
    top: targetTop,
    behavior: immediate || dampedScrollMedia.matches ? "auto" : "smooth"
  });
};

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add("visible");
    revealObserver.unobserve(entry.target);
  });
}, {
  threshold: 0.14,
  rootMargin: "0px 0px -40px 0px"
});

document.querySelectorAll(".reveal").forEach((element) => {
  if (!element.closest(".expertise, .innovation, .projects-section, .approach-section, .research")) {
    revealObserver.observe(element);
  }
});

const carouselItems = [
  { url: "https://images.unsplash.com/photo-1761882835101-02ab45ac0726?ixlib=rb-4.1.0&auto=format&fit=crop&q=80&w=690", title: "MAXX PHAM" },
  { url: "https://images.unsplash.com/photo-1661980494567-40a5e01b699b?ixlib=rb-4.1.0&auto=format&fit=crop&q=80&w=685", title: "BOXIEN BAY" },
  { url: "https://images.unsplash.com/photo-1761882725885-d3d8bd2032d1?ixlib=rb-4.1.0&auto=format&fit=crop&q=80&w=687", title: "AUSIZE MAM" },
  { url: "https://images.unsplash.com/photo-1761775915848-467e41c1c4db?ixlib=rb-4.1.0&auto=format&fit=crop&q=80&w=689", title: "RECLKTIKA" },
  { url: "https://images.unsplash.com/photo-1761078980679-e89e25fe279b?ixlib=rb-4.1.0&auto=format&fit=crop&q=80&w=687", title: "SONYPOO" },
  { url: "https://images.unsplash.com/photo-1760389005000-bf02bf24f463?ixlib=rb-4.1.0&auto=format&fit=crop&q=80&w=1123", title: "DONM FLY" },
  { url: "https://images.unsplash.com/photo-1761165307495-56bd564d322f?ixlib=rb-4.1.0&auto=format&fit=crop&q=80&w=663", title: "Snowy Mountain Highway" },
  { url: "https://images.unsplash.com/photo-1756299792672-157811bf1005?ixlib=rb-4.1.0&auto=format&fit=crop&q=80&w=1074", title: "FOGGY FOLS" },
  { url: "https://images.unsplash.com/photo-1572851899646-a1f69c664e1e?ixlib=rb-4.1.0&auto=format&fit=crop&q=80&w=1170", title: "DIM DARKO" },
  { url: "https://images.unsplash.com/photo-1759247178379-0e8eba83a4a6?ixlib=rb-4.1.0&auto=format&fit=crop&q=80&w=687", title: "BEALIVE" },
  { url: "https://images.unsplash.com/photo-1754968230523-052635c98f99?ixlib=rb-4.1.0&auto=format&fit=crop&q=80&w=736", title: "DOMEDOM ROME" },
  { url: "https://images.unsplash.com/photo-1643037508102-46fb319979c5?ixlib=rb-4.1.0&auto=format&fit=crop&q=80&w=764", title: "IKEIMON POVE" },
  { url: "https://images.unsplash.com/photo-1555803741-1ac759ac2f53?q=80&w=880&auto=format&fit=crop", title: "Wildflower Mountain Meadow" },
  { url: "https://images.unsplash.com/photo-1516705486637-7b01bf9b9d13?q=80&w=880&auto=format&fit=crop", title: "Mountain Valley Vista" },
  { url: "https://images.unsplash.com/photo-1512045519129-eb9ceb788555?q=80&w=880&auto=format&fit=crop", title: "Rugged Mountain Terrain" },
  { url: "https://images.unsplash.com/photo-1504198266287-1659872e6590?q=80&w=880&auto=format&fit=crop", title: "Mountain Wildflower Bloom" },
  { url: "https://images.unsplash.com/photo-1611582450053-0f056a82a68e?q=80&w=735&auto=format&fit=crop", title: "Mountain River Rapids" },
  { url: "https://images.unsplash.com/photo-1590872000386-4348c6393115?q=80&w=688&auto=format&fit=crop", title: "Lush Mountain Valley" }
];

const FULL_WIDTH_PX = 120;
const COLLAPSED_WIDTH_PX = 35;
const GAP_PX = 4;
const MARGIN_PX = 2;
const SWIPE_THRESHOLD = 0.3;
const VELOCITY_THRESHOLD = 500;

const projectsRail = document.querySelector("[data-projects-rail]");
const projectsThumbnails = document.querySelector("[data-projects-thumbnails]");
const projectsPrev = document.querySelector("[data-projects-prev]");
const projectsNext = document.querySelector("[data-projects-next]");

let activeProjectsIndex = 0;
let pointerStartX = null;
let pointerStartTime = 0;
let springFrame = null;
let projectsDragging = false;
let dragOriginX = 0;

const readTrackTranslateX = (track) => {
  const transform = getComputedStyle(track).transform;
  if (!transform || transform === "none") return 0;
  const matrix3dValues = transform.match(/matrix3d\(([^)]+)\)/);
  if (matrix3dValues) return Number(matrix3dValues[1].split(",")[12]);
  const matrixValues = transform.match(/matrix\(([^)]+)\)/);
  if (matrixValues) return Number(matrixValues[1].split(",")[4]);
  return 0;
};

const stopProjectsSpring = () => {
  if (springFrame === null) return;
  cancelAnimationFrame(springFrame);
  springFrame = null;
};

const fitProjectsThumbnails = () => {
  if (!projectsThumbnails) return;

  const track = projectsThumbnails.querySelector(".projects-thumbnail-track");
  const thumbnails = track?.querySelectorAll("[data-projects-thumbnail]");
  if (!track || !thumbnails?.length) return;

  const availableWidth = projectsThumbnails.clientWidth;
  const collapsedWidth = COLLAPSED_WIDTH_PX;
  const gap = Number.parseFloat(getComputedStyle(track).columnGap) || GAP_PX;
  const gapWidth = gap * (thumbnails.length - 1);
  const activeWidth = Math.max(
    0,
    Math.min(
      FULL_WIDTH_PX,
      availableWidth - collapsedWidth * (thumbnails.length - 1) - gapWidth
    )
  );

  track.style.setProperty("--projects-active-thumbnail-width", `${activeWidth}px`);
  track.style.width = `${Math.min(
    availableWidth,
    collapsedWidth * (thumbnails.length - 1) + activeWidth + gapWidth
  )}px`;
};

const createProjectsSlide = (item, index) => {
  const slide = document.createElement("article");
  slide.className = "projects-slide";
  slide.id = `projects-slide-${index}`;
  slide.dataset.projectsIndex = index;
  slide.setAttribute("role", "group");
  slide.setAttribute("aria-roledescription", "slide");
  slide.setAttribute("aria-label", `Slide ${index + 1} of ${carouselItems.length}: ${item.title}`);

  const image = document.createElement("img");
  image.className = "p-img";
  image.dataset.innerParallax = "true";
  image.src = item.url;
  image.alt = item.title;
  image.draggable = false;
  image.loading = desktopLayoutMedia.matches ? "eager" : "lazy";
  image.decoding = "async";

  const bar = document.createElement("div");
  bar.className = "projects-slide-bar";
  bar.setAttribute("aria-hidden", "true");

  const title = document.createElement("span");
  title.className = "projects-slide-title";
  title.textContent = `Title ${String(index + 1).padStart(2, "0")}`;

  const keywords = document.createElement("div");
  keywords.className = "projects-slide-keywords";
  ["Keyword 01", "Keyword 02", "Keyword 03"].forEach((label) => {
    const keyword = document.createElement("span");
    keyword.className = "projects-slide-keyword";
    keyword.textContent = label;
    keywords.append(keyword);
  });
  bar.append(keywords);

  const imageFrame = document.createElement("div");
  imageFrame.className = "projects-slide-image";
  imageFrame.append(image);

  slide.append(imageFrame);
  slide.append(bar);
  slide.append(title);

  return slide;
};

const updateProjectsState = (index = activeProjectsIndex, behavior = "smooth") => {
  if (!projectsRail || !carouselItems.length) return;

  activeProjectsIndex = Math.max(0, Math.min(index, carouselItems.length - 1));

  const track = projectsRail.querySelector(".projects-track");
  if (!track) return;

  if (springFrame !== null) {
    cancelAnimationFrame(springFrame);
    springFrame = null;
  }

  if (mobileLayoutMedia.matches) {
    track.style.transform = "none";
    track.querySelectorAll(".projects-slide").forEach((slide) => {
      slide.setAttribute("aria-hidden", "false");
    });
    return;
  }

  const slideWidth = track.querySelector('.projects-slide')?.getBoundingClientRect().width || projectsRail.clientWidth;
  const target = -activeProjectsIndex * slideWidth;
  const resolvedBehavior = dampedScrollMedia.matches ? "none" : behavior;

  if (resolvedBehavior === "none") {
    track.style.transform = `translate3d(${target}px, 0, 0)`;
  } else {
    const transform = getComputedStyle(track).transform;
    const matrix3dValues = transform !== "none" ? transform.match(/matrix3d\(([^)]+)\)/) : null;
    const matrixValues = transform !== "none" ? transform.match(/matrix\([^,]+,\s*[^,]+,\s*[^,]+,\s*[^,]+,\s*([^,]+),/) : null;
    let position = target;

    if (matrix3dValues) position = Number(matrix3dValues[1].split(",")[12]);
    else if (matrixValues) position = Number(matrixValues[1]);

    let velocity = 0;
    let previousTime = performance.now();

    const animateSpring = (time) => {
      if (projectsDragging) {
        springFrame = null;
        return;
      }

      const deltaTime = Math.min(0.032, (time - previousTime) / 1000);
      previousTime = time;
      velocity += ((target - position) * 300 - velocity * 30) * deltaTime;
      position += velocity * deltaTime;
      track.style.transform = `translate3d(${position}px, 0, 0)`;

      if (Math.abs(target - position) < 0.5 && Math.abs(velocity) < 0.5) {
        track.style.transform = `translate3d(${target}px, 0, 0)`;
        springFrame = null;
        return;
      }

      springFrame = requestAnimationFrame(animateSpring);
    };

    springFrame = requestAnimationFrame(animateSpring);
  }

  track.querySelectorAll(".projects-slide").forEach((slide, slideIndex) => {
    slide.setAttribute("aria-hidden", String(slideIndex !== activeProjectsIndex));
  });

  if (projectsPrev) projectsPrev.disabled = activeProjectsIndex === 0;
  if (projectsNext) projectsNext.disabled = activeProjectsIndex === carouselItems.length - 1;

  projectsThumbnails?.querySelectorAll("[data-projects-thumbnail]").forEach((thumbnail, thumbnailIndex) => {
    const isActive = thumbnailIndex === activeProjectsIndex;
    thumbnail.classList.toggle("is-active", isActive);
    thumbnail.setAttribute("aria-selected", String(isActive));
    thumbnail.tabIndex = isActive ? 0 : -1;
  });

  fitProjectsThumbnails();

  if (projectsThumbnails) {
    let scrollPosition = 0;

    for (let i = 0; i < activeProjectsIndex; i += 1) {
      scrollPosition += COLLAPSED_WIDTH_PX + GAP_PX;
    }

    scrollPosition += MARGIN_PX;

    const centerOffset = projectsThumbnails.offsetWidth / 2 - FULL_WIDTH_PX / 2;

    projectsThumbnails.scrollTo({
      left: scrollPosition - centerOffset,
      behavior: resolvedBehavior === "none" ? "auto" : "smooth"
    });
  }
};

const renderProjects = () => {
  if (!projectsRail) return;

  const track = document.createElement("div");
  track.className = "projects-track";

  carouselItems.forEach((item, index) => {
    track.append(createProjectsSlide(item, index));
  });

  projectsRail.replaceChildren(track);

  if (projectsThumbnails) {
    projectsThumbnails.replaceChildren();

    const thumbnailTrack = document.createElement("div");
    thumbnailTrack.className = "projects-thumbnail-track";

    carouselItems.forEach((item, index) => {
      const thumbnail = document.createElement("button");
      thumbnail.type = "button";
      thumbnail.className = "projects-thumbnail";
      thumbnail.dataset.projectsThumbnail = index;
      thumbnail.setAttribute("aria-label", `Show slide ${index + 1}: ${item.title}`);
      thumbnail.setAttribute("aria-controls", `projects-slide-${index}`);
      thumbnail.setAttribute("aria-selected", "false");
      thumbnail.setAttribute("role", "tab");
      thumbnail.tabIndex = index === 0 ? 0 : -1;

      thumbnail.addEventListener("click", () => updateProjectsState(index));

      thumbnail.addEventListener("keydown", (event) => {
        let nextIndex = null;

        if (event.key === "ArrowLeft") nextIndex = Math.max(0, index - 1);
        if (event.key === "ArrowRight") nextIndex = Math.min(carouselItems.length - 1, index + 1);
        if (event.key === "Home") nextIndex = 0;
        if (event.key === "End") nextIndex = carouselItems.length - 1;

        if (nextIndex === null) return;

        event.preventDefault();
        updateProjectsState(nextIndex);
        projectsThumbnails.querySelector(`[data-projects-thumbnail="${nextIndex}"]`)?.focus();
      });

      const image = document.createElement("img");
      image.src = item.url.replace(/w=\d+/, "w=240");
      image.alt = "";
      image.loading = "eager";
      image.decoding = "async";
      image.addEventListener("load", () => {
        image.classList.add("is-loaded");
      });

      thumbnail.append(image);
      thumbnailTrack.append(thumbnail);
    });

    projectsThumbnails.append(thumbnailTrack);
  }

  updateProjectsState(0, "none");
  requestAnimationFrame(updateMobileProjectsParallax);
};

const moveProjects = (direction) => updateProjectsState(activeProjectsIndex + direction);

const updateMobileProjectsParallax = () => {
  if (!projectsRail || !mobileLayoutMedia.matches) return;

  const railBounds = projectsRail.getBoundingClientRect();
  const railCenter = railBounds.left + railBounds.width / 2;

  projectsRail.querySelectorAll(".projects-slide").forEach((slide) => {
    const image = slide.querySelector(".p-img");
    if (!image) return;

    const slideBounds = slide.getBoundingClientRect();
    const offset = (slideBounds.left + slideBounds.width / 2 - railCenter) / railBounds.width;
    const translateX = Math.max(-18, Math.min(18, -offset * 18));
    image.style.transform = `translateX(${translateX}px) scale(1.12)`;
  });
};

projectsPrev?.addEventListener("click", () => moveProjects(-1));
projectsNext?.addEventListener("click", () => moveProjects(1));

projectsRail?.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    moveProjects(-1);
  }

  if (event.key === "ArrowRight") {
    event.preventDefault();
    moveProjects(1);
  }
});

projectsRail?.addEventListener("pointerdown", (event) => {
  if (mobileLayoutMedia.matches) return;

  const track = projectsRail.querySelector(".projects-track");
  if (!track) return;

  projectsDragging = true;
  stopProjectsSpring();
  pointerStartX = event.clientX;
  pointerStartTime = performance.now();
  dragOriginX = readTrackTranslateX(track);
  projectsRail.setPointerCapture(event.pointerId);
  track.style.transition = "none";
});

projectsRail?.addEventListener("pointermove", (event) => {
  if (mobileLayoutMedia.matches) return;

  if (!projectsDragging || pointerStartX === null) return;

  const track = projectsRail.querySelector(".projects-track");
  if (!track) return;

  const distance = event.clientX - pointerStartX;
  track.style.transform = `translate3d(${dragOriginX + distance}px, 0, 0)`;
});

projectsRail?.addEventListener("pointerup", (event) => {
  if (mobileLayoutMedia.matches) return;

  if (!projectsDragging || pointerStartX === null) return;

  projectsDragging = false;
  const distance = event.clientX - pointerStartX;
  const elapsed = Math.max(1, performance.now() - pointerStartTime);
  pointerStartX = null;

  if (
    Math.abs(distance / elapsed) * 1000 > VELOCITY_THRESHOLD ||
    Math.abs(distance) > projectsRail.clientWidth * SWIPE_THRESHOLD
  ) {
    moveProjects(distance < 0 ? 1 : -1);
  } else {
    updateProjectsState(activeProjectsIndex);
  }

  projectsRail.releasePointerCapture?.(event.pointerId);
});

projectsRail?.addEventListener("pointercancel", () => {
  if (mobileLayoutMedia.matches) return;

  projectsDragging = false;
  pointerStartX = null;
  updateProjectsState(activeProjectsIndex);
});

projectsRail?.addEventListener("scroll", updateMobileProjectsParallax, { passive: true });

const clearSectionTitleReveal = (element) => {
  element.style.removeProperty("opacity");
  element.style.removeProperty("transform");
  element.style.removeProperty("color");
};

const clampProgress = (value) => Math.max(0, Math.min(1, value));

const remapProgress = (value, start, end) => clampProgress((value - start) / (end - start));

const getSectionProgress = (
  section,
  start = sectionRevealDefaults.titleStart,
  end = sectionRevealDefaults.titleEnd
) => {
  const rect = section.getBoundingClientRect();
  const headerHeight = header?.offsetHeight || 0;
  const revealTravel = Math.max(1, window.innerHeight - headerHeight);
  const rawProgress = clampProgress(
    (window.innerHeight - rect.top) / revealTravel
  );

  return remapProgress(rawProgress, start, end);
};

const getRevealOpacity = (progress) => {
  const revealProgress = clampProgress(progress);
  const easedProgress = revealProgress ** 2.6;
  return 0.02 + easedProgress * 0.98;
};

const applySectionTitleReveal = (element, progress) => {
  if (!element) return getRevealOpacity(progress);

  const revealOpacity = getRevealOpacity(progress);
  const section = element.closest(".section");
  element.style.opacity = section?.classList.contains("is-content-scroll-linked")
    ? "1"
    : String(revealOpacity);
  element.style.transform = "none";
  element.style.color = "var(--fgColor-default)";
  return revealOpacity;
};

const triggerSectionContentReveal = (section) => {
  const record = sectionRevealRecords.get(section);
  if (!record) return;

  section.classList.remove("is-content-scroll-linked", "is-content-visible", "is-content-scroll-triggered");
  record.layout.style.removeProperty("opacity");
  record.content.style.removeProperty("opacity");
  // Commit the reset before restarting every descendant animation.
  void record.content.offsetWidth;
  section.classList.add("is-content-visible", "is-content-scroll-triggered");
};

const setSectionContentScrollProgress = (section, progress) => {
  const record = sectionRevealRecords.get(section);
  if (!record) return;

  section.classList.remove("is-content-visible", "is-content-scroll-triggered");
  section.classList.add("is-content-scroll-linked");
  record.layout.style.opacity = String(getRevealOpacity(progress));
  record.content.style.removeProperty("opacity");
};

const resetSectionContentState = (section, pendingNavigationReveal = false) => {
  const record = sectionRevealRecords.get(section);
  if (!record) return;

  section.classList.remove(
    "is-content-visible",
    "is-content-scroll-linked",
    "is-content-scroll-triggered"
  );
  record.layout.style.removeProperty("opacity");
  record.content.style.removeProperty("opacity");
  record.content.style.removeProperty("transform");
  record.content.querySelectorAll(".section-reveal-item").forEach((item) => {
    item.style.removeProperty("opacity");
    item.style.removeProperty("transform");
  });
  record.wasIntersecting = false;
  record.pendingNavigationReveal = pendingNavigationReveal;
};

const requestSectionContentReplay = (section) => {
  const record = sectionRevealRecords.get(section);
  if (!record) return;

  resetSectionContentState(section, true);
  const rect = section.getBoundingClientRect();
  const headerHeight = header?.offsetHeight || 0;
  const isVisible = rect.bottom > headerHeight && rect.top < window.innerHeight;
  if (isVisible) {
    const progress = getSectionProgress(
      section,
      sectionRevealDefaults.contentStart,
      sectionRevealDefaults.contentEnd
    );
    if (progress > 0) {
      record.pendingNavigationReveal = false;
      triggerSectionContentReveal(section);
    }
  }
};

let previousScrollPosition = window.scrollY;
let scrollDirection = "down";
let expertiseHoverScrollTimer = null;

window.addEventListener("scroll", () => {
  document.documentElement.classList.add("is-page-scrolling");
  window.clearTimeout(expertiseHoverScrollTimer);
  expertiseHoverScrollTimer = window.setTimeout(() => {
    document.documentElement.classList.remove("is-page-scrolling");
  }, 150);
}, { passive: true });

const updateSectionContentLifecycle = (onlySection = null) => {
  const currentScrollPosition = window.scrollY;
  if (currentScrollPosition > previousScrollPosition + 0.5) scrollDirection = "down";
  if (currentScrollPosition < previousScrollPosition - 0.5) scrollDirection = "up";

  const viewportTop = header?.offsetHeight || 0;
  const viewportBottom = window.innerHeight;
  const navigationActive = document.documentElement.classList.contains(
    "is-navigation-scrolling"
  );

  const records = onlySection
    ? [sectionRevealRecords.get(onlySection)].filter(Boolean)
    : [...sectionRevealRecords.values()];

  records.forEach((record) => {
    const rect = record.section.getBoundingClientRect();
    const isIntersecting = rect.bottom > viewportTop && rect.top < viewportBottom;
    const enteredAfterExit = isIntersecting && !record.wasIntersecting;

    if (
      !isIntersecting &&
      record.wasIntersecting
    ) {
      resetSectionContentState(record.section);
    }

    if (!isIntersecting) {
      record.wasIntersecting = false;
      return;
    }

    if (record.pendingNavigationReveal) {
      const contentProgress = getSectionProgress(
        record.section,
        sectionRevealDefaults.contentStart,
        sectionRevealDefaults.contentEnd
      );
      if (contentProgress > 0) {
        record.pendingNavigationReveal = false;
        triggerSectionContentReveal(record.section);
      }
    } else if (enteredAfterExit && scrollDirection === "down") {
      resetSectionContentState(record.section);
      const contentProgress = getSectionProgress(
        record.section,
        sectionRevealDefaults.contentStart,
        sectionRevealDefaults.contentEnd
      );
      if (contentProgress > 0) triggerSectionContentReveal(record.section);
    } else if (
      scrollDirection === "up" &&
      !navigationActive &&
      previousScrollPosition - currentScrollPosition >= 48
    ) {
      setSectionContentScrollProgress(record.section, getSectionProgress(record.section));
    } else if (record.section.classList.contains("is-content-scroll-linked")) {
      setSectionContentScrollProgress(record.section, getSectionProgress(record.section));
    } else if (!record.section.classList.contains("is-content-visible")) {
      const contentProgress = getSectionProgress(
        record.section,
        sectionRevealDefaults.contentStart,
        sectionRevealDefaults.contentEnd
      );
      if (contentProgress > 0) triggerSectionContentReveal(record.section);
    }

    record.wasIntersecting = true;
  });

  previousScrollPosition = currentScrollPosition;
};

const updateScrollLinkedReveals = () => {
  if (dampedScrollMedia.matches || !desktopLayoutMedia.matches) {
    document.querySelectorAll(".section-intro").forEach(clearSectionTitleReveal);
    sectionRevealRecords.forEach((record) => {
      resetSectionContentState(record.section);
    });
    previousScrollPosition = window.scrollY;
    return;
  }

  const renderTimeline = (section, title) => {
    if (!section) return;

    const titleProgress = getSectionProgress(section);

    applySectionTitleReveal(title, titleProgress);
  };

  const navigationActive = document.documentElement.classList.contains("is-navigation-scrolling");
  updateSectionContentLifecycle(navigationActive ? navigationTargetSection : null);
  const titles = navigationActive
    ? [...document.querySelectorAll(".section-intro")].filter(
        (title) => title.closest(".section") === navigationTargetSection
      )
    : [...document.querySelectorAll(".section-intro")];

  titles.forEach((title) => {
    renderTimeline(title.closest(".section"), title);
  });

};

const renderScrollEffects = () => {
  scrollFrame = null;

  const placeholderTop = footerPlaceholder?.getBoundingClientRect().top ?? window.innerHeight;
  const revealTop = Math.max(0, Math.min(window.innerHeight, placeholderTop));

  document.querySelector(".footer")?.style.setProperty(
    "--footer-revealTop",
    `${revealTop}px`
  );

  updateScrollLinkedReveals();
  updateActiveChapter();
};

function scheduleScrollEffects() {
  if (scrollFrame !== null) return;

  scrollFrame = requestAnimationFrame(renderScrollEffects);
}

const fitFooterCta = () => {
  if (!footerCta || !footerCtaText) return;

  if (footerCtaFitFrame !== null) cancelAnimationFrame(footerCtaFitFrame);

  footerCtaFitFrame = requestAnimationFrame(() => {
    footerCtaFitFrame = null;

    const ctaStyle = getComputedStyle(footerCta);
    const horizontalPadding =
      Number.parseFloat(ctaStyle.paddingLeft) +
      Number.parseFloat(ctaStyle.paddingRight);

    const availableWidth = Math.max(
      1,
      footerCta.clientWidth - horizontalPadding
    );

    const testSize = 100;

    footerCtaText.style.fontSize = `${testSize}px`;

    const renderedWidth = footerCtaText.getBoundingClientRect().width;
    if (!renderedWidth) return;

    footerCtaText.style.fontSize =
      `${testSize * availableWidth / renderedWidth}px`;

    scheduleScrollEffects();
  });
};

if (footerCta && "ResizeObserver" in window) {
  new ResizeObserver(fitFooterCta).observe(footerCta);
}

if (document.fonts) {
  Promise.all([
    document.fonts.ready,
    document.fonts.load('600 100px "Manrope"'),
    document.fonts.load('400 100px "Inter"'),
    document.fonts.load(
      '800 100px "Outfit"',
      footerCtaText?.textContent || "KYPSELE LABS"
    )
  ])
    .then(() => {
      fitFooterCta();
      document.documentElement.classList.remove("fonts-pending");
    })
    .catch(() => {
      fitFooterCta();
      document.documentElement.classList.remove("fonts-pending");
    });
} else {
  fitFooterCta();
  document.documentElement.classList.remove("fonts-pending");
}

const enableNativeScroll = () => {
  if (nativeScrollEnabled) return;

  window.addEventListener("scroll", scheduleScrollEffects, { passive: true });
  nativeScrollEnabled = true;
};

const disableNativeScroll = () => {
  if (!nativeScrollEnabled) return;

  window.removeEventListener("scroll", scheduleScrollEffects);
  nativeScrollEnabled = false;
};

const setupDampedScroll = () => {
  if (dampedScrollMedia.matches || mobileLayoutMedia.matches || typeof Lenis !== "function") {
    if (lenis) {
      lenis.destroy();
      lenis = null;
    }

    enableNativeScroll();
    scheduleScrollEffects();
    return;
  }

  if (!lenis) {
    disableNativeScroll();

    lenis = new Lenis({
      autoRaf: true,
      lerp: 0.075,
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1,
      syncTouch: false
    });

    lenis.on("scroll", scheduleScrollEffects);
  } else {
    disableNativeScroll();
  }

  scheduleScrollEffects();
};

const resolveHashTarget = (href) => {
  if (href === "#about") return footerPlaceholder;
  try { return document.getElementById(decodeURIComponent(href.slice(1))); }
  catch { return null; }
};

const navigateToHash = (href, immediate = false, updateHistory = false) => {
  if (!href || href === "#") return;
  immediate ||= dampedScrollMedia.matches;

  const target = resolveHashTarget(href);
  if (!target) return;
  sectionRevealRecords.forEach((record) => { record.pendingNavigationReveal = false; });

  const activeId = href === "#about"
    ? "about"
    : href.slice(1);

  const targetSection = target.closest(".section");
  const viewportCenter = window.innerHeight / 2;
  const sourceSection = chapterSections.find((section) => {
    const rect = section.getBoundingClientRect();
    return rect.top <= viewportCenter && rect.bottom >= viewportCenter;
  });
  const isHeroToExpertise = sourceSection?.id === "home" && activeId === "expertise";
  if (targetSection && sectionRevealRecords.has(targetSection)) {
    requestSectionContentReplay(targetSection);
  }

  setActiveChapter(activeId);

  if (navigationCompletionTimer !== null) {
    window.clearTimeout(navigationCompletionTimer);
    navigationCompletionTimer = null;
  }
  const navigationToken = ++navigationRequestToken;
  const navigationComplete = () => {
    if (navigationToken !== navigationRequestToken) return;
    if (navigationCompletionTimer !== null) {
      window.clearTimeout(navigationCompletionTimer);
      navigationCompletionTimer = null;
    }
    document.documentElement.classList.remove("is-navigation-scrolling");
    clearNavigationIntermediateSections();
    navigationTargetSection = null;
    scheduleScrollEffects();
  };

  navigationTargetSection = targetSection && sectionRevealRecords.has(targetSection)
    ? targetSection
    : null;
  markNavigationIntermediateSections(targetSection);

  if (!immediate) {
    document.documentElement.classList.add("is-navigation-scrolling");
    // The hero transition lasts longer than ordinary chapter navigation.
    navigationCompletionTimer = window.setTimeout(navigationComplete, isHeroToExpertise ? 3100 : 2200);
  } else {
    document.documentElement.classList.remove("is-navigation-scrolling");
    clearNavigationIntermediateSections();
    navigationTargetSection = null;
  }

  scrollToElement(
    target,
    0,
    immediate,
    isHeroToExpertise ? 2.7 : null,
    immediate ? null : navigationComplete
  );

  scheduleScrollEffects();

  if (updateHistory && window.location.hash !== href) {
    history.pushState(null, "", href);
  }
};

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const href = link.getAttribute("href");

    if (
      !href ||
      href === "#" ||
      !resolveHashTarget(href)
    ) return;

    event.preventDefault();
    navigateToHash(href, false, true);
  });
});

window.addEventListener("popstate", () => {
  requestAnimationFrame(() => {
    navigateToHash(
      window.location.hash || "#home",
      true,
      false
    );
  });
});

const restoreLandingScroll = () => {
  navigateToHash(window.location.hash || "#home", true);
};

const handleMotionPreferenceChange = () => {
  setupDampedScroll();
  updateProjectsState(activeProjectsIndex, "none");
};

dampedScrollMedia.addEventListener?.(
  "change",
  handleMotionPreferenceChange
);

mobileLayoutMedia.addEventListener?.(
  "change",
  () => {
    setupDampedScroll();
  }
);

window.addEventListener("resize", () => {
  const enteredDesktop = desktopLayoutMedia.matches && !wasDesktopLayout;
  wasDesktopLayout = desktopLayoutMedia.matches;
  const viewportCenter = window.innerHeight / 2;
  const currentSection = chapterSections.find((section) => {
    const rect = section.getBoundingClientRect();
    return rect.top <= viewportCenter && rect.bottom >= viewportCenter;
  });
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const clampedByResize = window.scrollY >= maxScroll - 1 &&
    desktopViewportAnchor?.scrollY > window.scrollY + 1;
  const anchor = desktopLayoutMedia.matches &&
    (enteredDesktop ||
      currentSection?.id === desktopViewportAnchor?.id ||
      Math.abs(window.scrollY - desktopViewportAnchor?.scrollY) <= 1 ||
      clampedByResize)
    ? desktopViewportAnchor
    : null;
  const scrollAtResize = window.scrollY;
  if (resizeAnchorFrame !== null) {
    cancelAnimationFrame(resizeAnchorFrame);
    resizeAnchorFrame = null;
  }

  lenis?.resize?.();
  fitFooterCta();
  updateProjectsState(activeProjectsIndex, "none");

  if (anchor) {
    restoringDesktopViewportAnchor = true;
    resizeAnchorFrame = requestAnimationFrame(() => {
      resizeAnchorFrame = null;
      if (Math.abs(window.scrollY - scrollAtResize) > 1) {
        restoringDesktopViewportAnchor = false;
        scheduleScrollEffects();
        return;
      }
      const section = document.getElementById(anchor.id);
      if (section) {
        const rect = section.getBoundingClientRect();
        const desiredTop = window.innerHeight / 2 - rect.height * anchor.progress;
        const targetScroll = Math.max(0, window.scrollY + rect.top - desiredTop);

        if (lenis) lenis.scrollTo(targetScroll, { immediate: true });
        else window.scrollTo(0, targetScroll);
      }

      restoringDesktopViewportAnchor = false;
      scheduleScrollEffects();
    });
  } else {
    restoringDesktopViewportAnchor = false;
    scheduleScrollEffects();
  }
});

window.addEventListener("pageshow", (event) => {
  if (!event.persisted) restoreLandingScroll();
  lenis?.resize();
  scheduleScrollEffects();
});

const cancelNavigationScroll = () => {
  if (!document.documentElement.classList.contains("is-navigation-scrolling")) return;
  ++navigationRequestToken;
  window.clearTimeout(navigationCompletionTimer);
  navigationCompletionTimer = null;
  navigationTargetSection = null;
  sectionRevealRecords.forEach((record) => { record.pendingNavigationReveal = false; });
  clearNavigationIntermediateSections();
  document.documentElement.classList.remove("is-navigation-scrolling");
  lenis?.scrollTo(window.scrollY, { immediate: true });
  scheduleScrollEffects();
};

window.addEventListener("wheel", cancelNavigationScroll, { passive: true, capture: true });
window.addEventListener("touchstart", cancelNavigationScroll, { passive: true });
window.addEventListener("keydown", (event) => {
  const navigationKeys = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
  if (!navigationKeys.includes(event.key)) return;

  cancelNavigationScroll();

  if (
    !desktopLayoutMedia.matches ||
    !["ArrowUp", "ArrowDown"].includes(event.key) ||
    event.target instanceof Element &&
    event.target.closest("input, textarea, select, [contenteditable=\"true\"]")
  ) return;

  const targets = [...chapterSections, footerPlaceholder].filter(Boolean);
  const viewportCenter = window.innerHeight / 2;
  const currentIndex = targets.findIndex((target) => {
    const rect = target.getBoundingClientRect();
    return rect.top <= viewportCenter && rect.bottom >= viewportCenter;
  });
  if (currentIndex < 0) return;

  const direction = event.key === "ArrowDown" ? 1 : -1;
  const target = targets[currentIndex + direction];
  if (!target) return;

  event.preventDefault();
  navigateToHash(target === footerPlaceholder ? "#about" : `#${target.id}`, true);
});

renderProjects();
setupDampedScroll();
restoreLandingScroll();
scheduleScrollEffects();
