---
title: Introduction
description: What Lobo is, what it gives you, and how it is put together.
---

Lobo is a declarative UI library for Rust. You describe your interface as a tree of widgets,
keep state in signals, and Lobo builds, lays out and draws it on desktop (macOS, Linux,
Windows), the web (`wasm32`) and mobile (iOS, Android).

If you have used Flutter, the model will feel familiar: widgets are small structs, composite
widgets `build` other widgets, and `Row`, `Column`, `Stack`, `Scaffold` and friends work the
way you expect.

## What you get

- **Widgets and the `ui!` macro.** `#[derive(Widget)]` turns a struct into a widget with named
  fields. `ui!` builds trees from them, and a missing required field is a compile error.
- **Fine-grained state.** A `Signal<T>` read inside `build` subscribes that node only. Setting
  it rebuilds the nodes that read it, nothing else.
- **A responsive UI thread.** On desktop, rendering runs on its own thread, and heavy work goes
  to a worker thread with `worker::run`, which sends its result back to a signal. The
  [web](/docs/platforms/web/) runs both on the main thread by default.
- **Ready-made components.** All 28 entries of the Material component catalog, plus layout,
  virtualized lists and grids, animation, navigation, dialogs, forms, and IDE-style docking.
  The default theme uses the shadcn/ui Zinc palette.
- **Text input and accessibility.** Selection, clipboard, IME and soft keyboards, and a
  semantic tree bridged to each platform's screen reader.
- **Two renderers.** A CPU renderer (`vello_cpu`) and a GPU renderer (`wgpu`, including
  WebGPU and WebGL2), with automatic fallback to CPU.
- **Editor and game tooling.** Show your engine's GPU textures inside the UI with no copy,
  take game-style keyboard and pointer-locked mouse input, and add shortcuts, context menus
  and native file dialogs. See [Editors and game viewports](/docs/guides/editor/).

## How it is organized

You depend on one crate, `lobo-ui`, and import it as `lobo`. It re-exports everything you need.

| Crate | What it does |
| --- | --- |
| `lobo-ui` | The public crate: re-exports `lobo-core` and adds the platform runners (desktop window and render thread, web canvas and worker, Android, C ABI for embedding) |
| `lobo-core` | The headless core: widgets, signals, layout, focus, input, navigation, animation, accessibility and the `Engine`. No windowing or GPU code |
| `lobo-macros` | `ui!`, `#[derive(Widget)]`, `#[derive(Model)]` |
| `lobo-renderer` | The `Renderer` trait, geometry and paint types, the retained `Scene` and the `Frame` format |
| `lobo-renderer-cpu` | CPU renderer on `vello_cpu` |
| `lobo-renderer-gpu` | GPU renderer on `wgpu` |

## Status

Lobo is at **v0.3.0**, published on [crates.io](https://crates.io/crates/lobo-ui). Desktop is
tested end to end, and web, iOS and Android are only compile-checked. See
[Status](/docs/project/status/) for exactly what is verified.

## Next steps

- [Install Lobo](/docs/getting-started/installation/)
- [Build your first app](/docs/getting-started/first-app/)
- [Browse the widget catalog](/docs/widgets/catalog/)
