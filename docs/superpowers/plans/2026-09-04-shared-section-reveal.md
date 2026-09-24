# Shared Section Reveal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Unify section reveal behavior across all desktop sections.

**Architecture:** Centralize section lifecycle tracking in `script.js`. Keep
scroll-linked fading in the shared render loop, while timed content replay
uses one CSS class contract in `styles.css`.

**Tech Stack:** Vanilla JavaScript, CSS, IntersectionObserver, Lenis.

**Spec:** `docs/superpowers/specs/2026-09-04-shared-section-reveal-design.md`

## Global Constraints

- Preserve existing section markup and navigation contracts.
- Preserve mobile and reduced-motion fallbacks.
- Keep accordion behavior independent from reveal lifecycle.
- Avoid section-specific opacity or direction logic.
- Verify syntax and regression behavior after each task.

---

### Task 1: Map the shared lifecycle

**Files:**
- Modify: `script.js:27-95, 651-684`

- [ ] Replace observer-only reveal state with section records.
- [ ] Add centralized scroll position and direction tracking.
- [ ] Add geometry helpers for entry and complete exit.
- [ ] Keep current title reveal calculations unchanged.
- [ ] Run `node --check script.js`.

### Task 2: Implement replayable timed content reveals

**Files:**
- Modify: `script.js:68-95`
- Modify: `styles.css:877-905`

- [ ] Add one restart function for section content.
- [ ] Trigger it only after downward complete re-entry.
- [ ] Preserve partial reversal state without restarting.
- [ ] Replace one-shot observer unobserve behavior.
- [ ] Keep stagger values centralized through existing variables.
- [ ] Validate CSS braces and JavaScript syntax.

### Task 3: Unify navigation resets

**Files:**
- Modify: `script.js:144-163, 795-820`

- [ ] Reset reveal state for every configured section.
- [ ] Reset accordion state only for applications.
- [ ] Replay the clicked target after navigation begins.
- [ ] Ensure repeated clicks always restart the target reveal.
- [ ] Test every chapter navigation item manually.

### Task 4: Remove conflicting section overrides

**Files:**
- Modify: `script.js`
- Modify: `styles.css:877-905, 1325-1329`

- [ ] Remove obsolete per-section reveal branches.
- [ ] Ensure all section content uses shared classes.
- [ ] Keep mobile content visible without animation.
- [ ] Keep reduced-motion content visible without animation.
- [ ] Confirm applications accordion remains functional.

### Task 5: Regression verification

**Files:**
- Verify: `index.html`
- Verify: `script.js`
- Verify: `styles.css`

- [ ] Scroll downward through every section.
- [ ] Scroll upward through every section.
- [ ] Reverse before each section fully exits.
- [ ] Fully exit, then re-enter downward.
- [ ] Repeat navigation clicks for every section.
- [ ] Resize desktop and mobile breakpoints.
- [ ] Check debug guides and reduced motion.
- [ ] Record any browser-specific differences.
