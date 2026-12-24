---
title: Desktop
description: Run Lobo apps on macOS, Linux and Windows, choose a renderer, and use desktop-only features.
---

On desktop, `run_app` opens a window with [winit](https://github.com/rust-windowing/winit),
runs your widgets on the main thread and renders on a dedicated `lobo-render` thread.

```rust
use lobo::*;

fn main() -> Result<(), Box<dyn std::error::Error>> {
  run_app(ui!(App {
    title: "My app",
    window_size: Size::new(1024.0, 768.0),
    home: Home {},
  }))
}
```

## Renderers

| Feature | Renderer | Presents with |
| --- | --- | --- |
| `cpu` (default) | `vello_cpu` | `IOSurface` + `CALayer` on macOS (from the render thread), `softbuffer` on Linux and Windows |
| `gpu` | `wgpu` (Metal, Vulkan, DX12) | A `wgpu` surface |

With both features enabled, Lobo uses the GPU and falls back to the CPU renderer if no adapter
is available. Setup errors are returned from `run_app` rather than panicking. Set
`LOBO_CPU_UI=1` to force that fallback when you want to test it.

If your app depends on the renderer (for example, it shows its own GPU textures in an
`ExternalView`), start it with `run_app_with_window_renderers` instead of `run_app`. Your
callback gets the renderer each window selected, at startup and whenever it changes. See
[Editors and game viewports](/docs/guides/editor/#when-a-window-uses-the-cpu-renderer).

## Window features

| `App` field | Does |
| --- | --- |
| `title` | Window title; updates when it changes |
| `window_size` | Initial size in logical pixels (default 1280 × 720) |
| `on_close_requested` | Return `false` to keep the window open (unsaved changes) |
| `max_fps` | Cap the frame rate; `0` (default) follows the monitor |
| `fonts` | Extra font files |
| `perf_monitor`, `show_damage` | Debug overlays, compiled out of release builds |

Widgets set the mouse cursor with `CursorIcon` (through `MouseRegion`, `PointerListener` or
`set_cursor_icon`). `ThemeMode::System` follows the OS appearance live.

## More than one window

`SecondaryWindow` opens another OS window while it is mounted, sharing the same UI thread and
state. Docked panels can be torn off into their own windows this way. See
[Drag and drop, docking](/docs/guides/docking/).

Each window routes keys with its own modifier state and has its own pointer lock. Raw mouse
motion goes only to the focused window holding the OS grab, and a window that loses focus or
closes sends `RawInput::Cancel` to its listeners.

## Native menus (macOS)

`set_app_menus` adds your own menus to the macOS menu bar, before the Window menu.
`set_window_menu` adds entries inside the Window menu. Both are cheap to call on every build:
the native menu is rebuilt only when a title, shortcut or tick changes.

```rust
set_app_menus(vec![AppMenu::new(
  "File",
  vec![
    AppMenuItem::item("Save", "s", false, || println!("save")),
    AppMenuItem::separator(),
    AppMenuItem::item("Show Grid", "", true, || println!("toggle grid")),
  ],
)]);
```

`AppMenuItem::item` takes the title, the key that runs it with Cmd (`""` for none), whether it is
ticked, and the callback. Other platforms show no native menu, so draw a
[`MenuBar`](/docs/guides/navigation/#menus-and-tooltips) there. `has_window_menu()` is `true` when
the native menu is in the menu bar.

## Native dialogs

`pick_file(title, filters)` and `pick_folder(title)` open the system file dialog and return the
chosen path, or `None` if the user cancels. They are `async`; await them in a `spawn`ed task.

## Debugging

In debug builds:

- **F3** toggles the performance overlay, with UI thread and render thread times shown
  separately.
- **F4** flashes the regions redrawn each frame, so you can spot unnecessary repaints.

Set `RUST_LOG=trace` with `env_logger` to see framework logs.

## Headless rendering

With the `embedded-cpu` feature, `lobo::render_png(widget, width, height)` renders a widget tree
to PNG bytes without a window. Useful for snapshot tests and generating images in CI.
