# Website audit status

Stopped at the user's requested safe point.
Current working files match checkpoint `02-scroll-fixes`.
The full audit remains unfinished.

## Validated changes

- Timed reveals restart on repeated section navigation.
- Complete exits rearm subsequent downward reveals.
- Partial direction reversals preserve the current reveal mode.
- Reduced motion leaves section content visible.
- Mobile innovation cards remain visible without desktop masks.
- Longer navigation retains state until its intended completion.
- Wheel, touch, and keyboard input release navigation state.
- Superseded navigation clears stale section replay requests.
- Direct section hashes and browser destinations remain supported.
- Animation restart no longer accumulates completion listeners.
- Desktop animation styles are scoped to applicable preferences.

## Verification

`node tests/regression.cjs scroll . scroll-validated`

All 16 browser regression checks passed in Chrome.
JavaScript syntax checks passed for both active scripts.
Runtime console errors: zero during the validated suite.
Original inspection captured 36 viewport/section screenshots.
Widths inspected: 320, 390, 768, 1024, and 1440.
Original reduced-motion rendering was also inspected.
Historical inventory covers 60 HTML, CSS, and JavaScript files.
All 32 historical JavaScript syntax checks passed.
Historical backups were not modified or rendered comprehensively.

Active sources use Lenis, vanilla JavaScript, and CSS animations.
No GSAP or ScrollTrigger usage was found.

## Checkpoints

- `01-baseline`: Original files; seven original functionality checks passed.
- `02-scroll-fixes`: Current files; all sixteen checkpoint checks passed.

Baseline validation records working contracts, not bug-free status.
Original defect evidence remains under `tests/results/original/`.
Additional initial failures appear under `tests/results/original-defects/`.
Some initial geometry assertions were subsequently corrected.
The initial mixed suite also exposed test-state leakage.
The current runner restores viewport and motion after each test.
Treat screenshots and specific reproductions as primary defect evidence.

Snapshots include all root website sources and local assets.
External font, image, and Lenis URLs still require connectivity.
Snapshot manifests provide file hashes and validation reports.

## Confirmed remaining work

- Accordion reset permits stale animation frames to reopen disclosures.
- Accordion height measurements become stale after desktop resizing.
- Carousel springs can overwrite an active pointer drag.
- Mobile carousel offsets persist after returning to desktop.
- Mobile keyboard navigation does not scroll the visible gallery.
- Mobile parallax ignores reduced-motion preferences.
- Clipped footer links can receive invisible keyboard focus.
- Short-screen footer positioning overlaps content and clips wordmarks.
- Tablet hero headings can extend beyond the viewport.
- Fixed research heights overflow short desktop sections.
- Contact links contain inconsistent placeholder email addresses.
- Duplicate CSS and unused background code need remaining cleanup.

Responsive fixes and final full regression remain outstanding.
No `03-responsive-fixes` or `04-cleanup` checkpoint was created.

Resume with the remaining reproductions before further website edits.
Preserve both existing checkpoints throughout subsequent work.
