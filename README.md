# TDpretext

Text layout in TouchDesigner using [Pretext](https://github.com/chenglou/pretext) —
a 15 KB TypeScript text measurement library — rendered through a Web Render TOP
with optional bitmap obstacle avoidance.

## What's inside

- `TDpretext.toe` — TouchDesigner project with the Pretext integration and five layout presets
- `web/flow_demo.html` — standalone HTML demo of the Pretext text flow engine

## Requirements

- TouchDesigner 2023.12000 or newer
- Internet connection on first load (Pretext bundle is fetched from CDN)

## Usage

1. Open `TDpretext.toe` in TouchDesigner.
2. Select one of the bundled presets in the main container.
3. Edit text, rectangles, and obstacle inputs in real time.

## Related

This project is part of the [TD_starter_pack](https://github.com/GuiGPaP/TD_starter_pack)
ecosystem. The `td-pretext` Claude skill in that repo describes the architecture and
usage patterns in depth.

A pure-TouchDesigner variant (no Web Render TOP, native atlas + char instancing) lives
in the same starter pack under `TDPretextNative`.

## License

MIT — see [LICENSE](./LICENSE).
