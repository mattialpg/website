# Desktop Canonicalization Design

**Date:** 2026-09-25

## Goal

Canonicalise the desktop page structure without changing its current visual composition, interaction model or mobile behaviour.

## Scope

- Desktop only: `min-width: 981px`.
- Preserve the existing section order, content and section-specific visual compositions.
- Preserve `styles-mobile.css` unchanged.
- Preserve existing JavaScript interaction contracts.
- Add one authoritative desktop layer for shared section anatomy and typography.
- Keep section-specific classes only where they represent genuinely unique layout or content.
- Remove assets and runtime imports that are unused by the current page and cannot render.

## Canonical Section Anatomy

Desktop content sections use the shared structure:

```text
section
└── section-content
    └── section-layout
        ├── section-intro
        │   ├── section-heading
        │   └── section-lede
        └── section-body
```

Projects may use a heading-only `section-intro`. Hero remains intentionally specialised.

Existing classes such as `expertise-heading`, `innovation-heading` and `approach-heading` remain temporarily for mobile compatibility, but desktop typography must be owned by `section-heading` and `section-lede`.

## Desktop CSS Boundary

Create `styles-desktop.css` and wrap all rules in `@media (min-width: 981px)`. It owns the canonical desktop intro, heading and lede rules plus section modifier variables. Existing section CSS continues to own unique compositions such as expertise cards, the projects carousel, the approach timeline, innovation content and about statistics.

This isolates desktop canonicalisation from the current mobile stylesheet and creates a clear migration boundary for a later mobile pass.

## Cleanup

Remove the page-level `site-plasma-band` element and its `plasma-dots.js` import because the element is globally hidden in the active CSS. Remove the unused animated-arrow stylesheet import because the current page contains no animated-arrow component. Remove the now-unreferenced plasma and animated-arrow source files after verifying no active page references them.

Do not remove `footer.js` in this pass because its static background currently applies across desktop and mobile.

## Validation

- Add a structural test that requires the canonical section classes and desktop-only stylesheet.
- Assert `styles-desktop.css` is scoped to desktop.
- Assert the mobile stylesheet remains separately loaded.
- Assert dead plasma and animated-arrow resources are no longer loaded by `index.html`.
- Run the existing stylesheet separation and full browser regression suites where the local Playwright environment is available.
