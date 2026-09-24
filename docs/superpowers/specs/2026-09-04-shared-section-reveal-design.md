# Shared Section Reveal Design

## Goal

Make every desktop section use identical reveal lifecycle behavior.

## Requirements

- Downward re-entry after a complete exit replays timed content.
- Upward re-entry uses the existing scroll-linked fade.
- Partial direction reversals preserve current visual state.
- Navigation clicks reset and replay the target section.
- Pillars, applications, innovation, and research share one controller.
- Mobile and reduced-motion behavior remain accessible and stable.

## Architecture

Each section receives one lifecycle record. The record stores its section,
content root, reveal state, previous geometry, and last scroll direction.

A shared geometry pass identifies four transitions: downward entry, upward
entry, complete downward exit, and complete upward exit. Direction comes from
the centralized scroll position tracker. IntersectionObserver may assist
threshold detection, but it does not own reveal state.

Timed content animation uses a restartable CSS animation class. The class is
removed, layout is flushed, then re-added for every valid downward entry or
navigation reset. Scroll-linked title fading remains in the shared render
loop and controls only scroll-linked properties.

Navigation calls a shared reset function before scrolling. The target section
then receives an explicit replay request, independent of observer history.

Section-specific configuration is limited to content selectors and stagger
counts. No section may override lifecycle rules or opacity behavior.

## State transitions

```text
initial
  -> downward-entry: timed reveal
  -> upward-entry: scroll-linked fade
  -> partial-reversal: preserve state
  -> complete-exit: arm next downward replay
  -> navigation-reset: reset, then timed reveal
```

## Accessibility

Reduced motion bypasses timed transforms and scroll-linked fades. Content
remains visible. Accordion keyboard behavior remains unchanged.

## Verification

- Check every section while scrolling downward.
- Check every section while scrolling upward.
- Reverse direction before complete section exit.
- Exit fully, then re-enter downward.
- Click every navigation item repeatedly.
- Resize across desktop and mobile breakpoints.
- Validate JavaScript syntax and CSS brace balance.
