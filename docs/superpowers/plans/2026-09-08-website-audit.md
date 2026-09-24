# Website audit implementation plan

Goal: Preserve design while repairing demonstrated runtime failures.

Architecture: Static HTML, shared CSS, vanilla JavaScript, Lenis.
Scope: Active root files; legacy backups remain historical references.
No Git repository or matching shared project knowledge exists.

1. Inspect every active source before website edits.
2. Record baseline screenshots, interactions, and known failures.
3. Validate working contracts; create `01-baseline` with findings.
4. Repair reveal, navigation, and motion lifecycle failures.
5. Run existing contracts plus targeted regression reproductions.
6. Save `02-scroll-fixes` only after passing those checks.
7. Repair responsive sizing, accordion, carousel, and footer geometry.
8. Repeat scrolling, resizing, motion, and interaction regressions.
9. Save `03-responsive-fixes` after validating those fixes.
10. Remove proven unused code and conflicting declarations.
11. Compare rendered results against preceding validated snapshots.
12. Save `04-cleanup`; run final complete regression matrix.

Tests use real Chrome rendering through installed Playwright.
Cover slow/fast/reverse scrolling and complete section re-entry.
Cover navigation replay, history, rapid accordion switching, dragging.
Cover desktop/mobile transitions, keyboard navigation, and reduced motion.
Record screenshots, geometry, runtime errors, and external failures.
Snapshots contain all local runtime sources and assets.
Snapshot creation fails when its destination already exists.
Retain original defect evidence separately from passing regression reports.
