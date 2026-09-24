# Stylesheet Organization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reorder and consolidate `styles.css` by webpage order, with clear desktop and mobile sections.

**Architecture:** Keep shared tokens, reset, typography, and shell rules first. Place section rules in hero-to-footer order. Place responsive composition and overrides in dedicated desktop and mobile blocks, followed by motion and reduced-motion rules.

**Tech Stack:** Plain CSS, HTML, and existing Node/browser regression tooling.

**Spec:** `docs/superpowers/specs/2026-09-15-stylesheet-organization-design.md`

## Global Constraints

- Preserve the existing HTML structure and JavaScript contracts.
- Preserve computed visual behavior at desktop and mobile breakpoints.
- Keep the existing 981px, 680px, 360px, and 1321px thresholds.
- Merge scattered selectors when their declarations can share one rule.
- Do not commit changes.

---

### Task 1: Inventory and capture the current stylesheet contract

**Files:**
- Read: `styles.css`
- Read: `index.html`

- [ ] Record every active class selector and media-query threshold.
- [ ] Identify selectors referenced by JavaScript in `script.js`.
- [ ] Preserve the existing selector names and custom-property names.
- [ ] Use the current section order as the target sequence.

### Task 2: Rebuild shared and section styles in page order

**Files:**
- Modify: `styles.css`

- [ ] Keep root tokens, reset, global typography, links, containers, and shell layout first.
- [ ] Group header and chapter navigation near shell layout.
- [ ] Move hero rules together, including `.hero-subheading` responsive rules.
- [ ] Move pillars rules together and merge repeated `.pillar-link` declarations.
- [ ] Move applications rules together, including desktop card and mobile card rules.
- [ ] Move innovation rules together, including composition rules and node animation rules.
- [ ] Move research rules together, including carousel controls and thumbnails.
- [ ] Move footer rules together.
- [ ] Remove duplicate selectors created by the old scattered ordering.

### Task 3: Separate responsive, motion, and accessibility overrides

**Files:**
- Modify: `styles.css`

- [ ] Consolidate desktop-only layout rules under one labeled desktop section.
- [ ] Consolidate mobile rules under one labeled mobile section.
- [ ] Keep narrow mobile refinements grouped by 680px and 360px thresholds.
- [ ] Keep reduced-motion rules after responsive rules.
- [ ] Preserve navigation, reveal, and carousel state selectors.

### Task 4: Validate the reorganized stylesheet

**Files:**
- Read: `styles.css`
- Read: `index.html`
- Read: `script.js`

- [ ] Verify every class used by `index.html` still has its required styles.
- [ ] Verify every JavaScript-dependent selector remains unchanged.
- [ ] Verify no active `.hero-copy` reference remains.
- [ ] Verify the three navigation color variables remain referenced.
- [ ] Run available regression tests or report their absence.
- [ ] Inspect the final stylesheet for section order and duplicate selectors.

