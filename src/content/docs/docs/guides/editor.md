---
title: Editors and game viewports
description: Show your engine's GPU output with no copy, take game input with pointer lock, and add shortcuts, context menus, colour editing and file dialogs.
---

Lobo has the pieces a game or 3D editor needs: a live engine viewport inside docked panels,
game-style keyboard and mouse input, and the small interactions editors are made of. All of
this is desktop-only unless noted.

## A GPU viewport with no copy

With the `gpu` feature, Lobo can draw on **your** `wgpu` device. Your engine renders into a
texture, and Lobo shows that texture directly: no readback, no CPU image.

1. Create your device, then call `share_gpu` **before the first window opens**.
2. Render into a texture with `TEXTURE_BINDING` usage, holding sRGB-encoded colours with
   premultiplied alpha. An `*Srgb` format must list its non-sRGB twin in `view_formats`.
3. Register it under an `ExternalImage` id and show it with `ExternalView`.

```rust
use lobo::*;

/// Shows `texture` (rendered by your engine on the shared device) with no copy.
fn viewport(texture: wgpu::Texture) -> (Widget, Signal<ExternalImage>) {
  let size = texture.size();
  let image = ExternalImage::new(size.width, size.height);
  set_external_texture(image.id, texture);
  let frame = Signal::new(image);
  (ui!(ExternalView { image: frame.clone(), fit: ImageFit::Contain }), frame)
}

fn after_render(frame: &Signal<ExternalImage>, width: u32, height: u32) {
  frame.set(frame.peek().next_frame(width, height));
}

fn close_viewport(frame: &Signal<ExternalImage>) {
  remove_external_texture(frame.peek().id);
}
```

- **New frame:** call `next_frame` after each render. Only the `ExternalView` leaf repaints;
  nothing is rebuilt. If the texture was resized, call `set_external_texture` again with the
  new one.
- **Done with it:** call `remove_external_texture(id)` when the view closes. The GPU renderer
  releases the texture at its next frame, even if that id is never drawn again.
- `set_external_texture` and `remove_external_texture` can be called from any thread, so a
  separate render thread can publish its own frames.

### When a window uses the CPU renderer

External textures only draw on the GPU renderer. If a window falls back to the CPU renderer
(no adapter, or a driver problem), the view draws nothing. Run the app with
`run_app_with_window_renderers` to find out, and send CPU `ImageData` frames to an `Image`
instead:

```rust
fn run_editor(gpu: SharedGpu, home: Widget) -> Result<(), Box<dyn std::error::Error>> {
  share_gpu(gpu); // before the first window opens
  run_app_with_window_renderers(home, |renderers: &WindowRenderers| {
    let zero_copy = renderers.all_support_external_textures();
    println!("send {} frames", if zero_copy { "GPU texture" } else { "CPU ImageData" });
  })
}
```

The callback runs on the UI thread at startup, whenever a window opens or closes, and after
resume. `WindowRenderers` lists the renderer (`lobo::render_thread::RendererKind::Gpu` or
`Cpu`) of the main window and of each `SecondaryWindow`. For live CPU images, reuse one id with `ImageData::next_frame`, so the
renderer replaces its cached copy instead of keeping every frame. To test the CPU path in a
build with both backends, start the app with `LOBO_CPU_UI=1`.

## Game input

`RawInputListener` gives its child physical keys and relative mouse motion, the way a game
wants them:

```rust
fn game_view(child: Widget) -> Widget {
  ui!(GestureDetector {
    on_tap: || set_pointer_lock(Some("game")),
    child: RawInputListener {
      focus_id: "game",
      on_input: |input: &RawInput| match *input {
        RawInput::Key(k) if !k.repeat => {
          println!("{} {}", k.code, if k.pressed { "down" } else { "up" });
          true
        }
        RawInput::MouseMotion { dx, dy } => {
          println!("look {dx} {dy}");
          true
        }
        RawInput::Cancel => {
          println!("release every held key");
          true
        }
        _ => false,
      },
      child: child,
    },
  })
}
```

| Input | When the listener gets it |
| --- | --- |
| `RawInput::Key(KeyInput { code, key, pressed, repeat, modifiers })` | While it has keyboard focus (a press on it focuses it) or holds the pointer lock. `code` is the W3C `KeyboardEvent.code` name (`"KeyW"`, `"Space"`), the same on every layout |
| `RawInput::MouseMotion { dx, dy }` | Only while it holds the lock: `set_pointer_lock(Some(focus_id))`. The OS cursor is hidden and held in place |
| `RawInput::Cancel` | Escape releases the lock, the window loses focus or closes, or the locking listener unmounts. Clear held keys here, or they stick |

`ImeTarget { focus_id, cursor_rect, on_ime, child }` gives a view that draws its own text (a
terminal, a code editor) composed input: accents, Chinese, dictation.

Return `true` from `on_input` when you used the input: a used key press is not delivered
again as an ordinary key event, so `W` moves the camera instead of firing a shortcut.

Each OS window has its own pointer lock and modifier state. Motion goes only to the focused
window that holds the OS grab, so a game panel torn off into its own window keeps working.
Web and mobile hosts don't send raw input yet.

## Shortcuts, context menus and double-click

```rust
fn asset_row(name: &'static str) -> Widget {
  ui!(Shortcuts {
    bindings: vec![
      Shortcut::primary('s', || println!("save")),
      Shortcut::primary('z', || println!("redo")).shift(),
      Shortcut::key('f', || println!("frame selection")),
    ],
    child: ContextMenu {
      items: [
        PopupMenuItem { value: "rename", label: "Rename" },
        PopupMenuItem { value: "delete", label: "Delete" },
      ],
      on_selected: move |action: String| println!("{action} {name}"),
      child: GestureDetector {
        on_tap: move || println!("select {name}"),
        on_double_tap: move || println!("open {name}"),
        child: Text { text: name },
      },
    },
  })
}
```

- `Shortcut::primary` is Cmd on macOS and Ctrl elsewhere; add `.shift()` or `.alt()`.
  Plain-key shortcuts (`Shortcut::key`) step aside while a text field has focus.
- `ContextMenu` opens at the right-click. Any press outside closes it.
- `on_double_tap` fires for a second tap within 350 ms and 4 px of the first. `on_tap` still
  runs for both taps, so a click selects and a double-click selects and opens.

## Editing colours

`ColorPicker { value }` edits a `Signal<Color>` live (HSV square, hue and alpha bars, hex
readout). `ColorWell` is a swatch that opens it in a popup. Give it `on_applied` to stage
edits: the picker changes a draft, Apply writes `value` and calls `on_applied` once (only if
the colour changed), and dismissing the popup discards the draft. That gives you one undo
step per pick instead of one per drag.

```rust
fn tint_field(tint: Signal<Color>) -> Widget {
  ui!(ColorWell {
    value: tint,
    on_applied: |c: Color| println!("save #{:02X}{:02X}{:02X}{:02X}", c.r, c.g, c.b, c.a),
  })
}
```

## Native file dialogs

`pick_file(title, filters)` and `pick_folder(title)` open the system dialog (`NSOpenPanel`,
`IFileOpenDialog`, the XDG portal on Linux) and return `None` if the user cancels. Await them
in a task:

```rust
fn open_button(path: Signal<String>) -> Widget {
  ui!(TextButton {
    on_pressed: move || {
      let path = path.clone();
      spawn(async move {
        if let Some(file) = pick_file("Open scene", &[("Scenes", &["json5"])]).await {
          path.set(file.display().to_string());
        }
        Ok(())
      });
    },
    child: Text { text: "Open…" },
  })
}
```

## Panels and windows

Build the editor layout with [docking](/docs/guides/docking/). Two things help a live
viewport:

- `DockController::is_visible("game")` tells you whether a panel is on screen: the shown tab
  of its group, not behind a maximized panel. Read in `build`, it rebuilds when that changes,
  so you can skip rendering views nobody can see. `visible_panels()` lists them all.
- Moving a panel to another OS window keeps its state when you keep that state outside the
  panel. The viewport texture is drawn by that window on the same shared device.

For a browser of thumbnails that resizes with its panel, give `GridView` a `min_cell_width`
(see [Lists and scrolling](/docs/guides/lists/#grids)).

## Checking it on a real machine

The behaviour above is covered by headless tests in the repository (`tests/game_input.rs`,
`tests/windows.rs`, `tests/editor_widgets.rs`). To check detached-window input with real OS
events on macOS, run:

```bash
cargo run --example detached_input_smoke
```

It clicks a detached window, posts relative mouse motion, clicks the main window, and prints
`raw_motion=… blur_cancelled=… main_motion=…`. It exits `0` on a pass, `1` on a failure and
`2` when it can't run: the terminal needs permission under System Settings → Privacy &
Security → Accessibility to post input events.
