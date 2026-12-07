# Dependencies

Code edodeck ships or uses, kept here so that nothing needs a network
connection or an npm install. Each folder has a README with version, files
and how to update it.

`edoaudio/` and `edodraw/` are git submodules (edodeck's own libraries); after
cloning, run `git submodule update --init` (or clone with `--recursive`).
The others are third-party code, copied unchanged from official releases.

| Folder | Used for | In `dist/` |
|---|---|---|
| `edoaudio/` | Sound (`data-music`, `data-sound`) — [own library](https://github.com/bennof/edoaudio), submodule | bundled into `edodeck.*.js` |
| `edodraw/` | Drawing layer and its toolbar — [own library](https://github.com/bennof/edodraw), submodule | bundled into `edodeck.*` (JS and CSS) |
| `katex/` | Formulas (`data-tex`) — optional, the page includes it | `dist/vendor/katex/` |
| `jsxgraph/` | Function plots — optional, the page includes it | `dist/vendor/jsxgraph/` |
| `qrcode-generator/` | Tests only: reference for edodeck's own QR encoder | — |

edodeck never loads KaTeX or JSXGraph by itself. The build (`esbuild.config.mjs`) copies
the shipped ones to `dist/vendor/` without their READMEs. Licenses: see
`../THIRD-PARTY-LICENSES.md`.
