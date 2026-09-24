# Stylesheet Organization Design

**Date:** 2026-09-15

## Goal

Reorganize `styles.css` so its rules follow the webpage order and clearly separate desktop, mobile, motion, and accessibility overrides.

## Scope

- Preserve the existing HTML structure and JavaScript contracts.
- Preserve computed visual behavior at desktop and mobile breakpoints.
- Keep the existing 981px, 680px, 360px, and 1321px thresholds.
- Merge scattered selectors when their declarations can share one rule.
- Keep reusable tokens, reset rules, and layout primitives before page sections.
- Arrange sections as hero, pillars, applications, innovation, research, and footer.
- Group chapter navigation with the surrounding page-shell layout.
- Keep desktop-only rules in a clearly labeled desktop section.
- Keep mobile overrides in one clearly labeled mobile section.
- Keep motion and reduced-motion overrides after responsive layout rules.

## Proposed Structure

1. Root tokens and global reset.
2. Shared typography, links, containers, and page-shell layout.
3. Header and chapter navigation.
4. Hero.
5. Pillars.
6. Applications.
7. Innovation.
8. Research.
9. Footer.
10. Desktop composition and desktop-only refinements.
11. Mobile composition and mobile-only refinements.
12. Motion and reduced-motion overrides.

Base rules remain shared where possible. Section-specific responsive rules move into the matching responsive blocks. Existing selector specificity and declaration order must remain sufficient for the same computed styles.

## Validation

- Verify every active selector remains present after reordering.
- Verify no active `.hero-copy` selector remains.
- Verify all root color tokens remain referenced correctly.
- Run the existing regression test command from the project scripts.
- Compare desktop and mobile screenshots when the local test tooling supports it.

## Files

- Modify: `styles.css`
- Create: this design record

