const header = document.getElementById("header");
const footerPlaceholder = document.querySelector(".footer-placeholder");
const footerCta = document.querySelector(".footer-cta");
const footerCtaText = footerCta?.querySelector("span");

const contactOverlay = document.querySelector("[data-contact-overlay]");
const contactPanel = contactOverlay?.querySelector(".contact-panel");
const contactCloseButton = contactOverlay?.querySelector(".contact-close");
const contactForm = contactOverlay?.querySelector("[data-contact-form]");
const contactStatus = contactOverlay?.querySelector("[data-contact-status]");
const pageRoots = [
  document.querySelector(".site-layout"),
  document.querySelector(".footer")
].filter(Boolean);
let contactRestoreFocus = null;
let contactCloseTimer = null;

const setPageInert = (inert) => {
  pageRoots.forEach((root) => {
    root.inert = inert;
  });
};

const setBackgroundScrollLocked = (locked) => {
  if (locked) lenis?.stop();
  else lenis?.start();
};

const getContactFocusableElements = () => [...contactPanel?.querySelectorAll(
  "button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled])"
) || []].filter((element) => {
  const style = getComputedStyle(element);
  return style.display !== "none" && style.visibility !== "hidden";
});

const closeContactOverlay = () => {
  if (!contactOverlay || contactOverlay.hidden) return;

  contactOverlay.classList.remove("is-open");
  document.documentElement.classList.remove("is-contact-open");
  document.body.classList.remove("is-contact-open");
  window.clearTimeout(contactCloseTimer);
  contactCloseTimer = window.setTimeout(() => {
    contactOverlay.hidden = true;
    setPageInert(false);
    setBackgroundScrollLocked(false);
    const restoreTarget = contactRestoreFocus;
    contactRestoreFocus = null;
    restoreTarget?.focus();
  }, 220);
};

const openContactOverlay = (event) => {
  if (!contactOverlay) return;

  event.preventDefault();
  cancelNavigationScroll();
  window.clearTimeout(contactCloseTimer);
  contactRestoreFocus = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
  contactOverlay.hidden = false;
  document.documentElement.classList.add("is-contact-open");
  document.body.classList.add("is-contact-open");
  setPageInert(true);
  setBackgroundScrollLocked(true);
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
  const activeIndex = focusable.indexOf(document.activeElement);

  if (event.shiftKey) {
    if (activeIndex <= 0) {
      event.preventDefault();
      last.focus();
    }
  } else if (activeIndex === -1 || activeIndex === focusable.length - 1) {
    event.preventDefault();
    first.focus();
  }
});

const MAILTO_URL_LIMIT = 1800;

const buildContactMailto = (name, email, message) => {
  const subject = encodeURIComponent("Website enquiry");
  const shortenedNote = "\n\n[Message shortened to fit an email link. The rest is still in the form.]";
  const hrefFor = (text) => {
    const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${text}`);
    return `mailto:hello@kypselelabs.com?subject=${subject}&body=${body}`;
  };

  if (hrefFor(message).length <= MAILTO_URL_LIMIT) {
    return { href: hrefFor(message), shortened: false };
  }

  let low = 0;
  let high = message.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (hrefFor(`${message.slice(0, mid)}${shortenedNote}`).length <= MAILTO_URL_LIMIT) low = mid;
    else high = mid - 1;
  }

  return {
    href: hrefFor(`${message.slice(0, low)}${shortenedNote}`),
    shortened: true
  };
};

contactForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!contactForm.reportValidity()) return;

  const formData = new FormData(contactForm);
  const { href, shortened } = buildContactMailto(
    String(formData.get("name") || "").trim(),
    String(formData.get("email") || "").trim(),
    String(formData.get("message") || "").trim()
  );

  if (contactStatus) {
    contactStatus.textContent = shortened
      ? "Your email app should open with a shortened message. If it does not, write to hello@kypselelabs.com."
      : "Your email app should open with this message. If it does not, write to hello@kypselelabs.com.";
  }
  window.location.href = href;
});

const chapterNavItems = [...document.querySelectorAll("[data-chapter]")];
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
    if (isActive) item.setAttribute("aria-current", "true");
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
  if (!element.closest(".expertise, .innovation, .projects-section, .approach-section")) {
    revealObserver.observe(element);
  }
});

const carouselItems = [
  {
    title: "MD Simulations of Human Sigma-1 Receptor Trimer Uncover Cholesterol-Dependent Stabilization and Ligand-Specific Dynamics",
    shortTitle: "Sigma-1 receptor dynamics",
    pillar: "Molecular Modelling & Simulation",
    journal: "Journal of Chemical Information and Modeling",
    year: 2026,
    doi: "https://doi.org/10.1021/acs.jcim.6c01322",
    description: "Atomistic simulations reveal how cholesterol and ligands influence receptor stability and dynamics.",
    keywords: ["Molecular dynamics", "Membrane proteins", "Ligand interactions"],
    image: null
  },
  {
    title: "A Reinforcement Learning-Guided Genetic Algorithm Integrating Medicinal Chemistry-Inspired Molecular Transformations",
    shortTitle: "AI-guided molecular design",
    pillar: "AI, Cheminformatics & Bioinformatics",
    journal: "Journal of Chemical Information and Modeling",
    year: 2026,
    doi: "https://doi.org/10.1021/acs.jcim.6c00397",
    description: "Reinforcement learning and evolutionary search enable chemically informed molecular design.",
    keywords: ["Reinforcement learning", "Generative design", "Medicinal chemistry"],
    image: null
  },
  {
    title: "AMALPHI: A Machine Learning Platform for Predicting Drug-Induced Phospholipidosis",
    shortTitle: "AMALPHI",
    pillar: "Predictive Toxicology & Safety",
    journal: "Molecular Pharmaceutics",
    year: 2024,
    doi: "https://doi.org/10.1021/acs.molpharmaceut.3c00964",
    description: "A machine-learning approach to identifying drug candidates associated with phospholipidosis risk.",
    keywords: ["Drug safety", "Machine learning", "ADMET"],
    image: null
  },
  {
    title: "Development of Second-Generation Phenoxyethylpiperidines as Potent Sigma-1 Receptor Agonists with Neuroprotective Potential for Alzheimer’s Disease",
    shortTitle: "Sigma-1 agonist discovery",
    pillar: "Molecular Modelling & Simulation",
    journal: "Journal of Medicinal Chemistry",
    year: 2026,
    doi: "https://doi.org/10.1021/acs.jmedchem.5c03240",
    description: "A multidisciplinary medicinal chemistry study developing neuroprotective receptor agonists.",
    keywords: ["Drug discovery", "Structure-based design", "Neuroprotection"],
    image: null
  },
  {
    title: "GENERA: A Combined Genetic/Deep-Learning Algorithm for Multiobjective Target-Oriented De Novo Design",
    shortTitle: "GENERA",
    pillar: "AI, Cheminformatics & Bioinformatics",
    journal: "Journal of Chemical Information and Modeling",
    year: 2023,
    doi: "https://doi.org/10.1021/acs.jcim.3c00963",
    description: "A genetic and deep-learning strategy for target-oriented design with multiple optimisation objectives.",
    keywords: ["Deep learning", "De novo design", "Multiobjective optimisation"],
    image: null
  },
  {
    title: "CATMoS: Collaborative Acute Toxicity Modeling Suite",
    shortTitle: "CATMoS",
    pillar: "Predictive Toxicology & Safety",
    journal: "Environmental Health Perspectives",
    year: 2021,
    doi: "https://doi.org/10.1289/EHP8495",
    description: "Collaborative predictive modelling supports large-scale acute chemical toxicity assessment.",
    keywords: ["Chemical safety", "Acute toxicity", "Consensus modelling"],
    image: null
  },
  {
    title: "Structure-Based Prediction of hERG-Related Cardiotoxicity: A Benchmark Study",
    shortTitle: "hERG cardiotoxicity",
    pillar: "Predictive Toxicology & Safety",
    journal: "Journal of Chemical Information and Modeling",
    year: 2021,
    doi: "https://doi.org/10.1021/acs.jcim.1c00744",
    description: "A benchmark of structure-based approaches for predicting hERG-associated cardiac safety liabilities.",
    keywords: ["Cardiotoxicity", "Structure-based modelling", "Safety"],
    image: null
  }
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
let ignoreProjectsScrollSync = false;
let ignoreProjectsScrollTimer = null;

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
  const activeWidth = Math.min(FULL_WIDTH_PX, Math.max(96, availableWidth));

  track.style.setProperty("--projects-active-thumbnail-width", `${activeWidth}px`);
  track.style.width = `${collapsedWidth * (thumbnails.length - 1) + activeWidth + gapWidth}px`;
};

const createProjectsSlide = (item, index) => {
  const slide = document.createElement("article");
  slide.className = "projects-slide";
  slide.id = "projects-slide-" + index;
  slide.dataset.projectsIndex = index;
  slide.setAttribute("role", "group");
  slide.setAttribute("aria-roledescription", "slide");
  slide.setAttribute("aria-label", "Publication " + (index + 1) + " of " + carouselItems.length + ": " + item.title);

  const imageFrame = document.createElement("div");
  imageFrame.className = "projects-slide-image";
  if (item.image) {
    const image = document.createElement("img");
    image.className = "p-img";
    image.dataset.innerParallax = "true";
    image.src = item.image;
    image.alt = item.imageAlt || "";
    image.draggable = false;
    image.loading = index === 0 ? "eager" : "lazy";
    image.decoding = "async";
    imageFrame.append(image);
  } else {
    const placeholder = document.createElement("div");
    placeholder.className = "projects-slide-placeholder";
    placeholder.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.className = "projects-slide-placeholder-label";
    label.textContent = "FIGURE PLACEHOLDER";
    const number = document.createElement("span");
    number.className = "projects-slide-placeholder-number";
    number.textContent = String(index + 1).padStart(2, "0") + " / " + String(carouselItems.length).padStart(2, "0");
    placeholder.append(label, number);
    imageFrame.append(placeholder);
  }

  const content = document.createElement("div");
  content.className = "projects-slide-content";
  const pillar = document.createElement("span");
  pillar.className = "projects-slide-pillar";
  pillar.textContent = item.pillar;
  const title = document.createElement("h3");
  title.className = "projects-slide-title";
  title.textContent = item.title;
  const description = document.createElement("p");
  description.className = "projects-slide-description";
  description.textContent = item.description;
  const journal = document.createElement("p");
  journal.className = "projects-slide-journal";
  journal.textContent = item.journal + " · " + item.year;
  const keywords = document.createElement("div");
  keywords.className = "projects-slide-keywords";
  keywords.setAttribute("aria-label", "Research methods");
  item.keywords.forEach((label) => {
    const keyword = document.createElement("span");
    keyword.className = "projects-slide-keyword";
    keyword.textContent = label;
    keywords.append(keyword);
  });
  const publicationLink = document.createElement("a");
  publicationLink.className = "projects-slide-link";
  publicationLink.href = item.doi;
  publicationLink.target = "_blank";
  publicationLink.rel = "noopener noreferrer";
  publicationLink.textContent = "Read publication";
  publicationLink.setAttribute("aria-label", "Read publication: " + item.title);

  content.append(pillar, title, description, journal, keywords, publicationLink);
  slide.append(imageFrame, content);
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

  const resolvedBehavior = dampedScrollMedia.matches ? "none" : behavior;

  if (mobileLayoutMedia.matches) {
    track.style.transform = "none";
    track.querySelectorAll(".projects-slide").forEach((slide) => {
      slide.setAttribute("aria-hidden", "false");
      slide.inert = false;
    });
    const slide = track.querySelectorAll(".projects-slide")[activeProjectsIndex];
    if (slide) {
      const left = slide.offsetLeft - (projectsRail.clientWidth - slide.clientWidth) / 2;
      ignoreProjectsScrollSync = true;
      window.clearTimeout(ignoreProjectsScrollTimer);
      projectsRail.scrollTo({
        left: Math.max(0, left),
        behavior: resolvedBehavior === "none" ? "auto" : "smooth"
      });
      ignoreProjectsScrollTimer = window.setTimeout(() => {
        ignoreProjectsScrollSync = false;
      }, resolvedBehavior === "none" ? 60 : 450);
    }
  } else {
    clearProjectsImageTransforms();

    const slideWidth = track.querySelector(".projects-slide")?.getBoundingClientRect().width || projectsRail.clientWidth;
    const target = -activeProjectsIndex * slideWidth;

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
      slide.inert = slideIndex !== activeProjectsIndex;
    });
  }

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

    const activeThumbnailWidth = Number.parseFloat(
      projectsThumbnails.querySelector(".projects-thumbnail-track")?.style.getPropertyValue("--projects-active-thumbnail-width")
    ) || FULL_WIDTH_PX;
    const centerOffset = projectsThumbnails.offsetWidth / 2 - activeThumbnailWidth / 2;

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

      const preview = document.createElement("span");
      preview.className = "projects-thumbnail-preview";
      const number = document.createElement("span");
      number.className = "projects-thumbnail-number";
      number.textContent = String(index + 1).padStart(2, "0");
      const label = document.createElement("span");
      label.className = "projects-thumbnail-label";
      label.textContent = item.shortTitle;
      preview.append(number, label);
      thumbnail.append(preview);
      thumbnailTrack.append(thumbnail);
    });

    projectsThumbnails.append(thumbnailTrack);
  }

  updateProjectsState(0, "none");
  requestAnimationFrame(updateMobileProjectsParallax);
};

const moveProjects = (direction) => updateProjectsState(activeProjectsIndex + direction);

const clearProjectsImageTransforms = () => {
  projectsRail?.querySelectorAll(".p-img").forEach((image) => {
    image.style.removeProperty("transform");
  });
};

const updateMobileProjectsParallax = () => {
  if (!projectsRail || !mobileLayoutMedia.matches) {
    clearProjectsImageTransforms();
    return;
  }

  const railBounds = projectsRail.getBoundingClientRect();
  if (!railBounds.width) return;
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

const syncProjectsIndexFromScroll = () => {
  if (!projectsRail || !mobileLayoutMedia.matches || ignoreProjectsScrollSync || projectsDragging) return;

  const slides = [...projectsRail.querySelectorAll(".projects-slide")];
  if (!slides.length) return;

  const railBounds = projectsRail.getBoundingClientRect();
  const railCenter = railBounds.left + railBounds.width / 2;
  let closest = 0;
  let best = Infinity;

  slides.forEach((slide, index) => {
    const rect = slide.getBoundingClientRect();
    const distance = Math.abs(rect.left + rect.width / 2 - railCenter);
    if (distance < best) {
      best = distance;
      closest = index;
    }
  });

  if (closest === activeProjectsIndex) return;
  activeProjectsIndex = closest;
  if (projectsPrev) projectsPrev.disabled = activeProjectsIndex === 0;
  if (projectsNext) projectsNext.disabled = activeProjectsIndex === carouselItems.length - 1;
  projectsThumbnails?.querySelectorAll("[data-projects-thumbnail]").forEach((thumbnail, thumbnailIndex) => {
    const isActive = thumbnailIndex === activeProjectsIndex;
    thumbnail.classList.toggle("is-active", isActive);
    thumbnail.setAttribute("aria-selected", String(isActive));
    thumbnail.tabIndex = isActive ? 0 : -1;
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
  try { projectsRail.setPointerCapture(event.pointerId); } catch { /* pointer already released */ }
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

  try { projectsRail.releasePointerCapture(event.pointerId); } catch { /* capture already released */ }
});

projectsRail?.addEventListener("pointercancel", () => {
  if (mobileLayoutMedia.matches) return;

  projectsDragging = false;
  pointerStartX = null;
  updateProjectsState(activeProjectsIndex);
});

projectsRail?.addEventListener("scroll", () => {
  updateMobileProjectsParallax();
  syncProjectsIndexFromScroll();
}, { passive: true });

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
      const alreadyVisible = record.section.classList.contains("is-content-visible") &&
        !record.section.classList.contains("is-content-scroll-linked") &&
        !record.section.classList.contains("is-content-scroll-triggered");
      if (alreadyVisible) return;

      record.section.classList.remove("is-content-scroll-linked", "is-content-scroll-triggered");
      record.section.classList.add("is-content-visible");
      record.layout.style.removeProperty("opacity");
      record.content.style.removeProperty("opacity");
      record.content.style.removeProperty("transform");
      record.wasIntersecting = true;
      record.pendingNavigationReveal = false;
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

    if (document.documentElement.classList.contains("is-contact-open")) lenis.stop();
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

window.addEventListener("wheel", (event) => {
  if (contactOverlay && !contactOverlay.hidden) {
    const insidePanel = event.target instanceof Element && event.target.closest(".contact-panel");
    if (!insidePanel) event.preventDefault();
    return;
  }
  cancelNavigationScroll();
}, { passive: false, capture: true });
window.addEventListener("touchstart", cancelNavigationScroll, { passive: true });
window.addEventListener("keydown", (event) => {
  const contactOpen = contactOverlay && !contactOverlay.hidden;
  const navigationKeys = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
  if (contactOpen) {
    const inField = event.target instanceof Element &&
      event.target.closest("input, textarea, select, [contenteditable=\"true\"]");
    const inControl = event.target instanceof Element &&
      event.target.closest("button, a, summary");
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(event.key)) {
      event.preventDefault();
    } else if (event.key === " " && !inField && !inControl) {
      event.preventDefault();
    }
    return;
  }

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
