<div align="center">

# 🖼️ App Wallpaper

**Give Paseo a real wallpaper — and keep every button, message and panel readable.**

[![License: MIT](https://img.shields.io/badge/license-MIT-8b5cf6.svg)](LICENSE)
[![Paseo](https://img.shields.io/badge/Paseo-%E2%89%A5%200.15.2-1b1a26.svg)](https://paseo.sh)
[![Paseo catalog](https://img.shields.io/badge/Paseo%20catalog-areb--al%2Fapp--wallpaper-8b5cf6.svg)](https://paseo.sh/plugins/areb-al/app-wallpaper)
[![Platforms](https://img.shields.io/badge/platforms-macOS%20%7C%20Windows%20%7C%20Linux%20%7C%20web-5d6f99.svg)](#requirements)

![App Wallpaper in Paseo](screenshots/1-accueil.jpg)

</div>

App Wallpaper is a [Paseo](https://paseo.sh) plugin that puts any image — photo, artwork, animated GIF —
behind the whole app. Instead of baking shadows into your picture, it lays smart, adjustable layers on
top: gradients that follow the real size of the sidebar, the composer and the side panels, plus a veil
for long chats. Swap the image whenever you like; the readability stays.

## ✨ Features

- **Any image, untouched** — JPG, PNG, WebP, animated GIF, MP4 or WebM video, up to 200 MB. The file is never edited.
- **Layout-aware gradients** — left, right and bottom gradients sized to the *actual* sidebar,
  right panel and composer, and they follow you when you resize them.
- **Readable everywhere** — a global veil for chat text, and a separate veil for side panels
  (terminal, files, Kanban…). Chats stay clear so the image shows through.
- **Glass behind the chat** — a blurred, darkened band with soft edges sits behind each message
  column, so long answers stay easy to read while the wallpaper shows on both sides.
- **Focus mode** — on screens without a chat (settings, plugin pages), the wallpaper fades to a blur
  or a darker tone, and comes back sharp when you return to a chat.
- **Portrait image** — an optional second image used when the window is taller than wide
  (the web app on a phone, a rotated monitor).
- **Gentle motion** — an optional, very slow zoom and drift; off when the system asks for less motion.
- **Gallery and rotation** — keep several images and switch every 5 min, 15 min, hour or day,
  the same image on every device at the same time; a *Next image* button skips ahead.
- **Adjustments** — brightness, saturation, blur and focal point, applied on display only.
- **Three fit modes** — *Fill window*, *Whole image with blurred edges* (no black bars, ever),
  or *Whole image with black bars*.
- **Sharpness check** — tells you live whether your image is downscaled (sharp) or stretched (blurry),
  and the minimum size to aim for.
- **Ultrawide-ready** — built and tested on a 5120 × 1440 (32:9) monitor.
- **Pick a file** — choose the image with your device's file picker; no path to type.
- **One click away** — an *App Wallpaper* entry in the sidebar opens the settings.

### Animated backgrounds

Open **App Wallpaper → Animated backgrounds → Browse shaders**. Browse 25 local shaders, including 20 community recipes from [21st.dev](https://21st.dev/community/shaders). Filter by color or favorites. Selecting a tile previews the original palette. Use the dropdown to keep a custom palette while switching. Only the selected preview animates. No 21st account or network request is needed at runtime.

Click the preview to enlarge it. Automatic follows the window aspect ratio. The other formats simulate different screens in the preview only. Smoke reacts to pointer movement. Choose a zoom level (100% uses the original recipe), palette, speed and frame rate, then select **Apply**. The preview runs at up to 15 FPS. Every preset shares the same scheduler. New configurations default to 15 FPS at up to 0.52 MP on AC power. At 30 and 60 FPS the resolution decreases to keep the pixel budget constant. Battery power, unknown power status or manual energy saver limits rendering to 10 FPS at 0.29 MP. Use **Slow down after** to choose 10 seconds, 30 seconds, 1, 2 or 5 minutes, or **Never** (default) to maintain the active frame rate. After the selected idle delay, the cap drops to 4 FPS on AC or 2 FPS in energy saver. Hidden and unfocused windows pause. Reduced motion displays a still frame. A visible preview pauses the wallpaper behind it. A static gradient is available without WebGL.

Rotation follows the clock across devices. With no favorites it cycles through the entire catalog, otherwise select at least two favorites. **Restore** switches back to the previous image, gallery or video while retaining applied shader preferences.

To run the optional rendering tests with Chrome installed, run `npm install --no-save --package-lock=false esbuild playwright` and `node tests/shaders.cjs` from the plugin directory.

### Adding a shader

Add a stable key to `shared/catalog.ts`. Import your WebGL1 fragment string there. The picker, favorites, rotation and power controls use this registry automatically. For a simple shader, follow this example inside the catalog object.

```ts
mist: {
  name: "Mist",
  colors: ["071731", "153253", "358994", "CEF5EE"],
  fragment: `precision mediump float;
    uniform vec4 u_scene;
    uniform vec3 u_colors[4];
    void main() {
      vec2 p = (gl_FragCoord.xy - 0.5 * u_scene.xy) / (u_scene.y * u_scene.w);
      float t = u_scene.z;
      float wave = 0.5 + 0.5 * sin(p.x * 4.0 + t + sin(p.y * 5.0 - t));
      gl_FragColor = vec4(mix(u_colors[0], u_colors[2], wave), 1.0);
    }`,
},
```

For 21st.dev recipes, use the packed vectors and optional pointer settings shown in Smoke. Keep all rendering and listeners in the shared engine. Run `npm run typecheck` and `paseo plugin reload app-wallpaper` after adding the entry.

### Memory use on macOS

For opaque 8-bit RGB PNGs over 4 MiB, the Mac hosting Paseo uses sips to create a quality-92 JPEG sized for the display, with extra room for motion. The original stays untouched. The sharpness indicator measures the displayed copy. Animated or transparent PNGs keep their original format. If conversion fails, the plugin serves the original.

Copies are stored under `$PASEO_HOME/cache/app-wallpaper` (by default `~/.paseo/cache/app-wallpaper`). Recent copies can remain after a wallpaper is removed. You can clear this folder while the plugin is stopped.

## 📸 Screenshots

| Chats, Kanban and side panels | Settings |
| --- | --- |
| ![Chats, Kanban and side panels](screenshots/2-conversations.jpg) | ![Settings](screenshots/3-reglages.jpg) |

## 🚀 Getting started

### Requirements

- **Paseo 0.15.2 or later**, with plugins enabled: *Settings → Plugins → Enable plugins*.
- The **desktop app** (tested on macOS and Windows; Linux uses the same app but is untested) or the **web app**.
- The iOS and Android apps are native and have no page to restyle: the plugin does nothing there.

### Install

From the [Paseo plugin catalog](https://paseo.sh/plugins/areb-al/app-wallpaper) (reviewed version):

```bash
paseo plugin add areb-al/app-wallpaper
```

Or find **App Wallpaper** in the plugin catalog inside the app.

Straight from GitHub (latest commit, not yet reviewed):

```bash
paseo plugin add git:Areb-AL/paseo-app-wallpaper
```

Check that it runs with `paseo plugin ls`: `app-wallpaper` should be `running`.

### Update and uninstall

```bash
paseo plugin update app-wallpaper
paseo plugin remove app-wallpaper   # also deletes its settings
```

## 🎛️ Usage

Open **App Wallpaper** in the sidebar (or *Settings → Plugins → App Wallpaper*).

| Setting | What it does |
| --- | --- |
| **Show wallpaper** | Turns the plugin on or off. |
| **Choose an image** | **Parcourir…** opens your device's file picker; the image is copied to the daemon host (`$PASEO_HOME/plugin-data/app-wallpaper/`). |
| **Image** | Or a path to an image on the daemon host, e.g. `~/Pictures/wallpaper.jpg`, then **Apply**. Leave empty for the bundled `assets/default-3840x3840.jpg`, a square image that fits any screen shape. |
| **Fit** | *Fill window* (crops a little), *Whole image, blurred edges*, or *Whole image, black bars*. |
| **Sharpness** | Image size vs. window size, with a warning when the image is stretched. |
| **Left / Right / Bottom gradient** | Strength of each gradient, from none to 100 %. |
| **Side panels** | Veil on panels next to a chat (terminal, files…). |
| **Glass behind the chat** | Strength of the blurred band behind each message column, from none to 100 %. |
| **Outside chats** | Focus mode on screens without a chat: *Blur*, *Dark* or *Unchanged*. |
| **Motion** | *None*, *Slow* or *Medium* zoom and drift. |
| **Focal point / Brightness / Saturation / Image blur** | Adjust how the image is shown; the file is never modified. |
| **Gallery** | Add images (**Browse…** or the main image), choose how often they change, skip with *Next image*. |
| **Portrait image** | Optional image for windows taller than wide, with its own **Browse…** button. |
| **Image veil** | Darkens the whole image so chat text stays legible. |

### Pick an image that stays sharp

Use an image **at least as large as your window**, in landscape:

| Screen | Aim for |
| --- | --- |
| 1080p | 1920 × 1080 |
| 1440p / MacBook | 2560 × 1440 or more |
| 4K | 3840 × 2160 |
| 49" 32:9 (e.g. Samsung Odyssey G9) | 5120 × 1440 |

Smaller images get stretched and look blurry.

## 🤝 Works well with

- **[Chat Polish](https://github.com/lthieu96/paseo-chat-polish)** by [@lthieu96](https://github.com/lthieu96)
  (`paseo plugin add lthieu96/chat-polish`) — redraws the chat timeline as one clean column and
  lets you build a custom theme with live contrast checks. App Wallpaper paints the background,
  Chat Polish polishes what sits on top: a dark theme whose **raised** and **control** colors
  match your wallpaper makes message cards and the composer blend in. Its themes also apply on
  iOS and Android, where App Wallpaper cannot draw.

Both plugins restyle Paseo's own interface and are designed to run side by side. App Wallpaper
is an independent project, not affiliated with Chat Polish.

## ⚙️ How it works

- `server/background.ts` reads the settings, loads the image from disk and sends it to the app.
- `client/web.ts` adds a `<style>` tag: the image and the gradients become the page background.
  The file is sent in 3 MB chunks and rebuilt as a Blob URL (Chromium rejects data URLs over 2 MB); videos play in a muted, looping `<video>` element.
- A `MutationObserver` finds large layout blocks with an opaque background and makes them transparent.
  Large panels that are not a chat get the side-panel veil. Dialogs, menus, message cards and the
  composer keep their own background.
- Settings are stored by Paseo on the daemon host (`defineSettings`) and shared by every connected app.


## ⚠️ Limitations

- Paseo has no official wallpaper API. The plugin relies on Paseo's `data-testid` markers
  (`left-sidebar-resize-handle`, `message-input-root`, `agent-chat-scroll`…), which are not a public
  API: a Paseo update can break it.
- No effect on the iOS and Android apps.
- The settings screen is in French and English (Auto follows Paseo's language).
- The image path is read on the machine running the Paseo daemon, not on the device you are using.

## 🩺 Troubleshooting

| Problem | Fix |
| --- | --- |
| Nothing changes | Check `paseo plugin ls` shows `running`, then reload the app (⌘R / Ctrl+R). |
| Wallpaper missing | The settings show *Image introuvable* (image not found) with the reason; `paseo plugin logs app-wallpaper` has details. |
| Blurry image | Look at **Sharpness** and use a larger image. |
| Black bars | Switch **Fit** to *Fill window* or *Whole image, blurred edges*. |
| Text hard to read | Raise **Image veil** to 65–85 %. |

## 🛠️ Development

```bash
npm install                     # type definitions only
npm run typecheck
paseo plugin install "$PWD"
paseo plugin reload app-wallpaper
paseo plugin logs app-wallpaper
```

Work happens on the `dev` branch; `main` only moves at releases, so installs from GitHub
(`paseo plugin update`) always get a finished version.

Plugin docs: <https://paseo.sh/docs/plugins>

## 🗺️ Roadmap

- Per-workspace wallpapers.
- A theme generated from the wallpaper colors.

## 🤝 Contributing

Issues and pull requests are welcome. Please describe your Paseo version and platform, and attach a
screenshot when something looks wrong.

## 📄 License

[MIT](LICENSE) © Areb ([@Areb-AL](https://github.com/Areb-AL))

Community sources and author credits are listed in `shared/community.ts`. After adding a preset, assign its color family in `client/ShaderGallery.tsx` and run `node tests/thumbnails.cjs` to regenerate the static WebP previews.

Use **Import shader** to paste the full **Copy prompt** text from 21st.dev. The importer matches supported packed WebGL1 effects against bundled shaders and stores only validated settings (up to 50 imports). Custom GLSL and JavaScript are never executed from pasted text. Review the still image, name the shader, then add it to the gallery. Select **Apply** to change the wallpaper. Thumbnails are cached on the device and fall back to the palette when unavailable.
