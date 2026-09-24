# `styles.css` cleanup design

## Goal and scope

Reduce redundant and unused CSS in `styles.css` without changing the rendered site. The cleanup covers the homepage and `research-detail.html`, desktop breakpoints, short viewports, interaction states, and reduced motion. `styles-mobile.css`, HTML, and JavaScript are outside this cleanup. Preserve all existing uncommitted edits, including the Expertise restyle and current background colour.

## Removal rule

Remove a declaration only when a later declaration necessarily supersedes it for every state in which the earlier one applies, or when its selector targets no element in either page and no element/class that JavaScript can create. Consolidate duplicate rules only when selector specificity, source order, media conditions, and cascade behavior remain equivalent. A rule merely inactive at one viewport is not dead.

Also remove styling for disabled or absent features when it has no visible effect. Keep the minimum `display: none` rule for the still-present plasma-band element so cleanup does not re-enable it. Keep styles used by the standalone research-detail page even if the homepage has no Research section.

## Work sequence

1. Capture baseline browser geometry and representative screenshots for homepage sections and the detail page at wide, medium, and short desktop sizes; include hover, contact overlay, and reduced-motion states where relevant.
2. Audit `styles.css` by selector and media scope. Remove proven-dead declarations and selectors in small groups, preserving authored values that are currently active.
3. Re-run the same browser checks after each group. Restore any rule whose removal changes computed styles or visible geometry unexpectedly.
4. Report what was removed, what was deliberately kept, and any pre-existing test failures. Do not change `styles-mobile.css` or silently rewrite product content.

## Acceptance criteria

- `styles.css` parses successfully, and no new horizontal overflow or section clipping occurs at the checked desktop viewports.
- Homepage and research-detail layouts, navigation rail, sticky sections, and interaction states remain visually and functionally equivalent to the baseline.
- Existing uncommitted changes remain intact; only `styles.css`, a focused regression test if needed, and this design/plan documentation may change.
- Claims of dead code are based on cascade/DOM evidence, not screenshot absence alone.
