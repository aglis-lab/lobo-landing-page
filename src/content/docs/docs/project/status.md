---
title: Status
description: What is done, what is verified, and what is not verified yet.
---

Lobo is at **v0.3.0**, published on [crates.io](https://crates.io/crates/lobo-ui). This page summarizes the
[production readiness audit](https://github.com/aglis-lab/lobo/blob/main/docs/production-readiness.md)
in the repository.

## Verified on every change

| Check | Result |
| --- | --- |
| `cargo fmt`, `cargo clippy -D warnings` | Clean |
| `cargo test --workspace` and `cargo test -p lobo-ui --all-features` | Passing (unit, integration and doc tests, none ignored) |
| `cargo doc` with warnings as errors | Clean |
| Web (`wasm32`), CPU | Builds |
| Web (`wasm32`), GPU | Does not build at the moment |
| iOS (`aarch64-apple-ios`) and Android (`aarch64-linux-android`) | Builds |
| CI | macOS, Linux and Windows desktop, web, iOS and Android, packaging |

## Done

- Background work off the UI thread on native targets, and rendering off the UI thread on desktop
  and standalone Android.
- A host-driven `Engine` with no windowing or backend dependencies.
- Text input with selection, clipboard, multi-line editing and IME.
- Accessibility on desktop, web, iOS and Android.
- Navigation, overlays, dialogs and modal focus trapping.
- Touch input with fling and overscroll physics; safe areas and keyboard avoidance on mobile.
- GPU and CPU renderers with automatic fallback.
- All 28 Material catalog entries plus virtualized lists and adaptive grids, drag and drop,
  docking and multiple windows.
- Editor and game tooling on desktop: zero-copy GPU viewports on a shared `wgpu` device,
  per-window renderer reporting for CPU fallback, raw keys and pointer-locked mouse motion per
  window, shortcuts, context menus, double-click, a staged colour picker and native file
  dialogs.

## Not verified yet

- **Web and mobile at runtime.** They are compile-checked in CI, but not yet exercised in
  browsers and on a range of physical devices.
- **Other machines.** Tests run headless; screen readers and GPU drivers beyond the developer's
  own setup have not been tested by hand.
- **Detached-window input with real OS events.** Headless tests cover it, and
  `cargo run --example detached_input_smoke` checks it on macOS, but that check needs
  Accessibility permission to post events and has not been re-run since the latest input
  changes. Windows and Linux are not checked yet.
- **Outside use.** No app outside the repository uses Lobo yet, so the API may still change
  before 1.0.

If you try Lobo on a browser or device, [open an issue](https://github.com/aglis-lab/lobo/issues)
with what you found.
