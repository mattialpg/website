# Desktop Canonicalization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Canonicalise the desktop page structure and remove demonstrably unused desktop resources while preserving the current desktop appearance, interactions and all mobile behaviour.

**Architecture:** Add a desktop-only stylesheet that owns shared section anatomy and typography. Keep existing section-specific layouts intact, add canonical classes to the current HTML and remove only resources that are provably unused by the active page.

**Tech Stack:** HTML, CSS, vanilla JavaScript, Node.js browser regression scripts, Playwright/Chrome.

**Spec:** `docs/superpowers/specs/2026-09-25-desktop-canonicalization-design.md`

## Global Constraints

- Desktop only: `min-width: 981px`.
- Do not modify `styles-mobile.css`.
- Do not change section order, page copy or section-specific visual composition.
- Do not change current interaction contracts in `script.js`.
- Preserve the existing 981px desktop boundary.
- Remove only resources with no active page consumer.

## Review Focus

- 981px boundary: canonical desktop rules activate at 981px but never below it.
- Mobile isolation: `styles-mobile.css` remains loaded and unchanged.
- Shared heading semantics: Expertise, Projects, Approach, Innovation and About expose canonical intro/heading classes.
- Existing section selectors: legacy section-specific classes remain present where mobile CSS still depends on them.
- Dead resources: the active page no longer loads hidden plasma or unused animated-arrow assets.

---

### Task 1: Pin desktop canonicalisation contracts

**Files:**
- Create: `tests/desktop-canonicalization.cjs`

**Interfaces:**
- Consumes: current `index.html` and linked stylesheets.
- Produces: structural regression assertions for the canonical desktop layer.

- [ ] **Step 1: Add assertions**

Assert that `index.html` loads `styles-desktop.css`, retains `styles-mobile.css`, no longer loads `animated-arrow.css` or `plasma-dots.js`, and contains `.section-intro`, `.section-heading` and `.section-lede` for the canonical content sections.

- [ ] **Step 2: Run the test and confirm it fails before production changes**

Run: `node tests/desktop-canonicalization.cjs`
Expected: FAIL because `styles-desktop.css` and canonical classes do not yet exist.

### Task 2: Canonicalise desktop HTML anatomy

**Files:**
- Modify: `index.html`

**Interfaces:**
- Consumes: existing section-specific classes required by mobile CSS.
- Produces: shared `.section-intro`, `.section-heading` and `.section-lede` hooks.

- [ ] **Step 1: Add canonical classes without removing mobile-dependent classes**

Expertise, Projects, Approach, Innovation and About receive shared intro and heading hooks. Supporting intro copy receives `.section-lede` where present.

- [ ] **Step 2: Remove dead page imports and hidden plasma markup**

Remove the active-page references to `animated-arrow.css`, `plasma-dots.js` and `.site-plasma-band`.

### Task 3: Add the authoritative desktop shared layer

**Files:**
- Create: `styles-desktop.css`
- Modify: `index.html`

**Interfaces:**
- Consumes: canonical classes from Task 2 and existing root variables from `styles.css`.
- Produces: desktop-only shared heading and intro rules.

- [ ] **Step 1: Scope the entire stylesheet to `@media (min-width: 981px)`**

- [ ] **Step 2: Define shared desktop heading and lede typography**

Use existing `--heading-*`, `--subtitle-*` and font variables. Do not introduce new visual values where existing values already define the current appearance.

- [ ] **Step 3: Define canonical intro alignment hooks while allowing section modifiers to keep unique grid/flex compositions**

### Task 4: Remove dead source files

**Files:**
- Delete: `animated-arrow.css`
- Delete: `plasma-dots.js`
- Delete: `plasma-band.js` only if no active page references remain.

**Interfaces:**
- Consumes: Task 2 page imports.
- Produces: smaller active source surface.

- [ ] **Step 1: Verify no active HTML or JavaScript references remain**

- [ ] **Step 2: Delete the unreferenced files**

### Task 5: Verify regression boundaries

**Files:**
- Test: `tests/desktop-canonicalization.cjs`
- Test: `tests/stylesheet-separation.cjs`
- Test: `tests/regression.cjs`

**Interfaces:**
- Consumes: final branch state.
- Produces: evidence that canonicalisation did not alter mobile isolation or page behaviour.

- [ ] **Step 1: Run structural canonicalisation test**

Run: `node tests/desktop-canonicalization.cjs`
Expected: PASS.

- [ ] **Step 2: Run stylesheet separation test**

Run: `node tests/stylesheet-separation.cjs`
Expected: PASS.

- [ ] **Step 3: Run full browser regression**

Run: `node tests/regression.cjs all . desktop-canonicalization`
Expected: existing suite passes with no new browser console errors.
