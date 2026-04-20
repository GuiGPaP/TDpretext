# TDpretext

Text layout in TouchDesigner powered by [Pretext](https://github.com/chenglou/pretext) —
a 15 KB TypeScript text measurement library — rendered inside a Web Render TOP with
Pretext segment/grapheme flow, bitmap-mask obstacle avoidance, and dual-region text
composition.

![status](https://img.shields.io/badge/TD-099.2025+-blue) ![license](https://img.shields.io/badge/license-MIT-green)

## What's inside

- `TDpretext.toe` — TouchDesigner project with the Pretext integration and 5 layout presets
- `TDPretext_web.tox` — self-contained export of the `TDPretext_web` COMP with the
  Pretext bundle embedded; drop it into any project without needing `web/vendor/`
- `web/flow_demo.html` — standalone HTML demo of the Pretext text-flow engine
  (openable in any browser, no TD required)
- `web/vendor/pretext.esm.js` — local bundled `@chenglou/pretext@0.0.5` runtime used
  by both TouchDesigner Web Render and the standalone demo
- `web/scripts/build_pretext_bundle.mjs` — rebuilds the vendored Pretext bundle from npm

## Presets

| Preset | Mode | Description |
|---|---|---|
| **editorial** | Circle obstacles | Dense serif reading layout flowing around the mouse pointer |
| **poster** | Circle obstacles | Oversized Impact type with floating obstacles |
| **kinetic** | Circle obstacles | Tight sans-serif with shadowed glyphs and animated obstacles |
| **textstring** | Physics | Verlet-dragged letters, grabbable with the mouse |
| **displaced** | Bitmap mask | Text flowing around (or inside) any TOP-fed silhouette |

## Features

- **Fixed-surface CEF + layout crop** — Web Render TOP runs at a stable max resolution
  and an internal `cropTOP` extracts the live-resizable layout rectangle. No CEF resize
  crashes, no black frames when the visible output shrinks/grows at runtime.
- **Baked-config HTML** — custom parameters are substituted directly into the page
  source on preset change, avoiding event-loop accumulation in long sessions.
- **Local Pretext bundle** — Web Render TOP loads the vendored `pretext.esm.js`
  through an internal `pretext_bundle` DAT and a generated `data:` module URL, so
  runtime loading is deterministic after checkout and does not depend on CDN or
  direct CEF `file:///` imports.
- **Live mouse tracking** — `setPointer()` JS injection for position, `interactMouse()`
  only on click transitions. Sub-3-frame perceived latency with
  `sharedtexture=False` + `maxrenderrate=60` (both pre-configured).
- **Adaptive mask resolution** — `res_obstacle` auto-sizes to the number of text lines
  (3× oversample, clamped 32-200 rows) so the Python span scan stays cheap.
- **Dual-text mode** — in the `displaced` preset, fill the mask silhouette with one
  text and the surrounding region with another, simultaneously.
- **Zone Gap** — adds a background-colored separator band between the two dual-text
  zones, useful when large glyphs or shadows from both regions visually collide.
- **External mask input** — drop any TOP on the COMP input connector to override the
  built-in silhouette source (Pretext's default is the included ghost image).
- **Save Preset button** — snapshot current parameters into the active preset entry
  of `par_to_webrender`, persisted across `.toe` saves.
- **Rename-safe** — all internal callbacks use `parent()` / relative `op('name')`
  references. Rename the COMP to whatever you want, the network keeps working.

## Pretext coverage

`TDPretext_web` is a specialized Web Render integration for obstacle-aware text flow,
not a full port of every upstream Pretext API.

| Status | Upstream Pretext functionality |
|---|---|
| Covered | `prepareWithSegments`, `layoutNextLine`, canvas `fillText` rendering, variable-width line flow around circles and bitmap row spans |
| Partial | `prepare`/`layout` are available in the vendored bundle for debug measurement, but not exposed as a general TD API |
| Not exposed | `layoutWithLines`, `walkLineRanges`, `measureLineStats`, `measureNaturalWidth`, `layoutNextLineRange`, `materializeLineRange`, `clearCache`, `setLocale`, and `rich-inline` |
| Internal defaults | `whiteSpace: "pre-wrap"` and `wordBreak: "normal"` are passed through the config path; no custom parameters expose them yet. `pre-wrap` preserves leading/trailing whitespace in **Text Content** and **Text Content 2** so typed padding spaces render as authored |

When `Word Wrap` is enabled, line breaking follows Pretext's segment/grapheme model.
When `Word Wrap` is disabled, the page uses a local char-by-char Canvas fallback for
continuous tiled text effects. `Repeat Text` only tiles whole strings while `Word Wrap`
is disabled; with `Word Wrap` enabled, the repeated source text keeps a single global
phase across obstacle segments and lines, then loops back only after the source phrase
has actually been consumed. A silhouette cut therefore continues the phrase through the
next available segment instead of restarting the beginning on each line. The same rule
applies to Text 2 in dual-text mode through `Word Wrap 2` and `Repeat Text 2`. The
repeat loop scales to short motifs such as a single `o`, so these patterns fill the full
available segment instead of stopping after a fixed number of repetitions. Short motifs
that expose zero-width graphemes (e.g. emoji variation selectors) also repeat correctly
— the renderer detects a degenerate empty line from Pretext as an end-of-stream signal
and resets the cursor before retrying. The `textstring` preset is a separate
Canvas/Verlet physics demo; it does not use Pretext's layout API.

## Custom parameters

The COMP exposes 46 custom parameters organized across 6 pages:

| Page | Parameters |
|---|---|
| **Preset** | Preset, Text Content, Text Content 2 (dual mode), Dual Text toggle, Save Preset pulse |
| **Text** | Font Family, Font Size, Font Weight, Line Height, Auto Lineheight, Word Wrap, Repeat Text |
| **Layout** | Max Width (CEF), Max Height (CEF), Layout Width, Layout Height, Padding, Min Segment Width |
| **Colors** | Text Color (RGBA), Background Color (RGB), Shadow Blur |
| **Obstacles** | Pointer Radius, Floating Obstacles, Obstacle Radius, Orb Opacity, Mask Opacity, Invert Mask, Bitmap Margin, Zone Gap |
| **Text 2** | Font Family 2, Font Size 2, Font Weight 2, Line Height 2, Auto Lineheight 2, Word Wrap 2, Repeat Text 2, Text Color 2 (RGBA), Shadow Blur 2 |

Irrelevant parameters grey out automatically based on the active preset (e.g. circle
obstacle controls disabled in bitmap mode, mask controls disabled in non-displaced
presets, Line Height disabled when Auto Lineheight is on).

## Architecture

```
   Custom params
        │
        ▼
   par_to_webrender (parexecDAT)
        │
        ├─► Preset change ───► bake flow_page from flow_page_template + pulse reload
        ├─► Max W/H change ──► bake + reload (CEF restart)
        ├─► Save Preset ─────► snapshot pars into PRESETS dict + rewrite this DAT
        ├─► Textcontent ─────► text_source DAT → inject_text → updateText (live JS)
        ├─► Textcontent2 ────► updateText2 (live JS, dual-mode only)
        └─► Other params ────► updateConfig JSON (live merge, no reload)

   flow_page (generated DAT)
        │  const CFG = { …baked values… }
        │  let text = …baked…; let text2 = …baked…
        │  import Pretext from pretext_bundle as a generated data: module URL
        ▼
   webrender_flow (CEF, fixed Max × Max)
        │
        ▼
   crop_layout (cropTOP, Layout W × Layout H) ──► out1 (COMP output)
```

See the [`td-pretext` Codex skill](../.agents/skills/td-pretext/) in the parent repo
for detailed reference documentation (atlas generation, layout algorithm, GLSL
rendering, Web Render input patterns).

## Requirements

- TouchDesigner **099.2025.32460** or newer (earlier builds untested)
- Windows 10/11 (the `sharedtexture=False` workaround is specifically for Windows CEF
  texture leakage; macOS/Linux untested)
- No internet connection is required at runtime after `web/vendor/pretext.esm.js`
  exists. Rebuilding that vendor file uses npm.

## Usage

1. Open `TDpretext.toe` in TouchDesigner.
2. Inside the COMP's custom parameters, pick a preset from the **Preset** page.
3. Tune font, layout size, obstacles, mask opacity, etc. on the other pages.
4. For the `displaced` preset:
   - Drag any TOP onto the COMP input connector to feed your own silhouette mask,
     or leave it empty to use the built-in ghost image.
   - Enable **Dual Text** to fill both inside and outside of the mask.
5. Press **Save Preset** to persist your tweaks into the active preset definition.

## Related

- Part of the [TD_starter_pack](https://github.com/GuiGPaP/TD_starter_pack) ecosystem.
- A pure-TouchDesigner variant (no Web Render TOP, native atlas + char instancing,
  0-frame latency) lives in the same starter pack under `TDPretextNative`.

## License

MIT — see [LICENSE](./LICENSE).

Pretext.js is MIT-licensed by Cheng Lou — [github.com/chenglou/pretext](https://github.com/chenglou/pretext).
The vendored Pretext license is copied to `web/vendor/pretext.LICENSE.txt`.
