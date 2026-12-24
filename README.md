<div align="center">

# 🖼️ App Wallpaper

**Give Paseo a real wallpaper — and keep every button, message and panel readable.**

[![License: MIT](https://img.shields.io/badge/license-MIT-8b5cf6.svg)](LICENSE)
[![Paseo](https://img.shields.io/badge/Paseo-%E2%89%A5%200.15.2-1b1a26.svg)](https://paseo.sh)
[![Paseo catalog](https://img.shields.io/badge/Paseo%20catalog-areb--al%2Fapp--wallpaper-8b5cf6.svg)](https://paseo.sh/plugins/areb-al/app-wallpaper)
[![Platforms](https://img.shields.io/badge/platforms-macOS%20%7C%20Windows%20%7C%20Linux%20%7C%20web-5d6f99.svg)](#requirements)

![App Wallpaper in Paseo](screenshots/1-accueil.jpg)

</div>

App Wallpaper is a [Paseo](https://paseo.sh) plugin that puts any image — photo, artwork, animated GIF,
video — or a live animated shader behind the whole app. Instead of baking shadows into your picture, it lays smart, adjustable layers on
top: gradients that follow the real size of the sidebar, the composer and the side panels, plus a veil
for long chats. Swap the image whenever you like; the readability stays.

## ✨ Features

- **Animated shaders** — 25 live WebGL backgrounds, 20 of them community recipes from
  [21st.dev](https://21st.dev/community/shaders), in a gallery with color filters, favorites and rotation.
- **Import from 21st.dev** — click *Copy prompt* on a 21st.dev shader and paste it into the plugin:
  it joins your gallery, no account or API key needed.
- **Easy on the GPU** — one shared engine caps the frame rate and resolution, slows down on battery,
  and pauses when Paseo is hidden or in the background.
- **Visual library** — the settings show your images, gallery and shaders as previews, in four tabs.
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

## 🌌 Animated shaders

Open **App Wallpaper → Shaders**. Every shader is bundled with the plugin, so the gallery works offline
and only the selected one is rendered.

- **Browse** — filter by color family, *My imports* or *Favorites*. Click a tile to preview it, click the
  preview to enlarge it, and simulate other screen formats (16:9, 16:10, 21:9, 32:9).
- **Tune** — zoom, palette (original or one of four presets), speed and frame rate, then **Apply**.
  **Restore** brings back your previous image, gallery or video.
- **Rotate** — switch shader every 1 min to every day, through your favorites or the whole catalog,
  the same one on every device at the same time.
- **Import** — on 21st.dev, open a shader and click **Copy prompt**. In the plugin, click
  **+ Import shader**, paste, check the still preview, name it and **Add to my gallery** (up to 50 imports).
  The pasted code is never run: the plugin recognizes effects it already bundles and keeps only their
  validated settings (colors, speed, shape…). Shaders built on an unknown effect are refused.

### Power use

Shaders are drawn by the GPU, so they cost more than a still image. A single scheduler keeps every shader in check:

| Situation | Limit |
| --- | --- |
| Default, on AC power | 15 FPS (30 or 60 available) |
| On battery, unknown power status, or *Energy saver* on | 10 FPS, lower resolution |
| Idle (optional *Slow down after*, off by default) | 4 FPS, 2 FPS in energy saver |
| Window hidden or not focused | Paused |
| A preview is open | Wallpaper paused behind it |

At 30 and 60 FPS the resolution drops to keep the same pixel budget. With *Reduce motion* turned on in
the system, a still frame is shown. Without WebGL, a static gradient is used.

### Lighter images on macOS

For opaque PNGs over 4 MB, the Mac running the Paseo daemon makes a screen-sized JPEG copy with
`sips` (stored in `$PASEO_HOME/cache/app-wallpaper`) and serves that instead. The original file is
never modified; animated or transparent PNGs are served as they are.

## 📸 Screenshots

![On a 32:9 ultrawide monitor](screenshots/2-ultrawide.jpg)

| Shader gallery | Images |
| --- | --- |
| ![Shader gallery](screenshots/3-shaders.jpg) | ![Images tab](screenshots/4-images.jpg) |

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

Open **App Wallpaper** in the sidebar (or *Settings → Plugins → App Wallpaper*). On desktop and web,
the settings are split into four tabs: **Images**, **Gallery**, **Shaders** and **Settings**.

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
| **Shaders** | Pick, tune, import and rotate animated backgrounds (see above). |
| **Frame rate / Energy saver / Slow down after** | Power limits for shaders. |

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
- `client/shader.ts` draws the selected shader on a full-window WebGL1 canvas;
  `client/shaderPower.ts` is the single scheduler that applies the frame-rate and power limits.
- `shared/catalog.ts` lists the bundled shaders; `client/importPrompt.ts` turns a pasted 21st.dev
  prompt into validated settings for one of them.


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

Optional rendering tests (need Chrome):

```bash
npm install --no-save --package-lock=false esbuild playwright
node tests/import.cjs && node tests/shaders.cjs
```

### Adding a shader

Add an entry with a stable key to `shared/catalog.ts`; the gallery, favorites, rotation and power
limits pick it up automatically. Then assign its color family in `client/ShaderGallery.tsx` and run
`node tests/thumbnails.cjs` to regenerate the still previews.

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

For 21st.dev recipes, reuse the packed uniforms shown in *Smoke* and *Silk*. Keep every render loop
and listener in the shared engine.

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

The MIT license covers the plugin's own code. It does **not** cover the community shaders listed
below (`shared/community.ts`, `shared/packed.ts` and the `violet`, `smoke` and `silk` entries of `shared/catalog.ts`, and their still previews in `client/shaderThumbs.ts`): they belong to their
authors and are used under the [21st.dev terms](https://21st.dev/terms), with credit and a link to
each original page. To reuse them, go to their pages on 21st.dev. Authors who want a shader
removed can open an issue, and it will be taken out in the next version.

### Shader credits

| Shader | Author | Page |
| --- | --- | --- |
| Violet Swirl | [@serafimcloud](https://21st.dev/@serafimcloud) | [21st.dev](https://21st.dev/community/shaders/violet-swirl-b81565f8-59b7-4860-93cb-bb6e4d950458) |
| Prism Aurora Veil | [@moonshot](https://21st.dev/@moonshot) | [21st.dev](https://21st.dev/community/shaders/prism-aurora-veil-dcd811aa-ef33-45cf-8969-29da25d84f81) |
| Warmth Ripple | [@serafimcloud](https://21st.dev/@serafimcloud) | [21st.dev](https://21st.dev/community/shaders/warmth-ripple-4e121c2b-b059-4f05-83f5-a1626b294cad) |
| Prism Fluted Orb | [@moonshot](https://21st.dev/@moonshot) | [21st.dev](https://21st.dev/community/shaders/prism-fluted-orb-1b5436e4-62d2-44ae-a2b8-8c51d0f3e3c2) |
| Prism Liquid Chrome | [@moonshot](https://21st.dev/@moonshot) | [21st.dev](https://21st.dev/community/shaders/prism-liquid-chrome-d22d6caf-1d3f-4d58-aceb-9fc00eae3ac2) |
| Electric Aura | [@serafimcloud](https://21st.dev/@serafimcloud) | [21st.dev](https://21st.dev/community/shaders/electric-aura-6105754a-2b84-4ac3-914d-3f6f51d0546c) |
| Prism Sliced Light | [@moonshot](https://21st.dev/@moonshot) | [21st.dev](https://21st.dev/community/shaders/prism-sliced-light-4a180869-91e1-40e0-8464-2fabf9e007a6) |
| Ocean Swirl | [@serafimcloud](https://21st.dev/@serafimcloud) | [21st.dev](https://21st.dev/community/shaders/ocean-swirl-dbe14abd-9770-4493-85cf-3bb10be6228a) |
| Prism Grain Mesh | [@moonshot](https://21st.dev/@moonshot) | [21st.dev](https://21st.dev/community/shaders/prism-grain-mesh-e1495759-e041-4bac-bf86-41458f85ef29) |
| Molten Cells | [@serafimcloud](https://21st.dev/@serafimcloud) | [21st.dev](https://21st.dev/community/shaders/molten-cells-399f42a5-1bb9-4343-9300-24789ee9dd4e) |
| Prism Dot Matrix | [@moonshot](https://21st.dev/@moonshot) | [21st.dev](https://21st.dev/community/shaders/prism-dot-matrix-df7f7c45-fcab-4c69-addf-f740f330a256) |
| Prism Folded Paper | [@moonshot](https://21st.dev/@moonshot) | [21st.dev](https://21st.dev/community/shaders/prism-folded-paper-50800fcf-a389-4770-9fe7-8aa97b065d68) |
| Crimson Veil | [@serafimcloud](https://21st.dev/@serafimcloud) | [21st.dev](https://21st.dev/community/shaders/crimson-veil-d73083f2-d0f0-4ad2-9bee-57429d4fd1e7) |
| Prism Light Pillars | [@moonshot](https://21st.dev/@moonshot) | [21st.dev](https://21st.dev/community/shaders/prism-light-pillars-4a22fd98-9bab-4e67-8c2c-04c71b78a666) |
| Prism Caustic Pool | [@moonshot](https://21st.dev/@moonshot) | [21st.dev](https://21st.dev/community/shaders/prism-caustic-pool-54dc7d15-5f87-4132-8f7c-6310f57613e7) |
| Kinetic Ink Warp | [@shehryarali8709](https://21st.dev/@shehryarali8709) | [21st.dev](https://21st.dev/community/shaders/kinetic-ink-warp-6238986a-a385-4809-89a3-0f3af48865f9) |
| Prism Pulse Rings | [@moonshot](https://21st.dev/@moonshot) | [21st.dev](https://21st.dev/community/shaders/prism-pulse-rings-45cdc214-670d-4fdf-b8c8-302d470fd62a) |
| Prism Bokeh Field | [@moonshot](https://21st.dev/@moonshot) | [21st.dev](https://21st.dev/community/shaders/prism-bokeh-field-7d7821f1-c411-4011-bbf5-5118d22afa78) |
| Parallel Waves | [@serafimcloud](https://21st.dev/@serafimcloud) | [21st.dev](https://21st.dev/community/shaders/parallel-waves-4115aa50-09dd-44e5-aae3-1fac57f74317) |
| Prism Ribbon Flow | [@moonshot](https://21st.dev/@moonshot) | [21st.dev](https://21st.dev/community/shaders/prism-ribbon-flow-904b4e75-2f3a-4226-be15-97bc65f0d50f) |
| Toxic Eclipse | [@yaoztorun](https://21st.dev/@yaoztorun) | [21st.dev](https://21st.dev/community/shaders/toxic-eclipse-9b0dd16e-234b-487c-aadb-083209306ecb) |
| Smoke, Silk | made with the 21st.dev Shader Builder | [21st.dev](https://21st.dev/community/shaders) |
