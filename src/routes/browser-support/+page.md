---
section: Guides
order: 2
---

# Browser support

The library targets Baseline newly available: the current versions of Chrome, Edge, Firefox and Safari.

## Baseline newly available

[Baseline](https://web.dev/baseline) marks the web platform features that work in every major browser. The library uses any feature in the newly available set without a fallback, and its tests run in Chromium, Firefox and WebKit to prove it. Older browsers aren't supported.

## Platform features

Popups, such as the combobox's list and the tooltip, rely on two features that older browsers lack:

- **The [Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API)** opens each popup in the top layer, above everything else, so no ancestor's `overflow` or `z-index` clips it.
- **[CSS anchor positioning](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_anchor_positioning)** places each popup next to the element it belongs to, and flips it to the other side when it doesn't fit.

Colors use `light-dark()` and `oklch()`, and styles use CSS nesting and logical properties, so the components follow right-to-left text.

One exception is a Firefox bug: it misplaces a popup whose direction differs from the page's, such as the combobox's list, a menubar's menus or a tooltip inside a right-to-left part of a left-to-right page ([bug 2019601](https://bugzilla.mozilla.org/show_bug.cgi?id=2019601)).
