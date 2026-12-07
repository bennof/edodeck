# Third-party code

Dependencies edodeck ships or uses, copied unchanged from their official
releases so that nothing needs a network connection or an npm install.
Each folder has a README with version, files and how to update it.

| Folder | Used for | In `dist/` |
|---|---|---|
| `katex/` | Formulas (`data-tex`) — optional, the page includes it | `dist/vendor/katex/` |
| `jsxgraph/` | Function plots — optional, the page includes it | `dist/vendor/jsxgraph/` |
| `qrcode-generator/` | Tests only: reference for edodeck's own QR encoder | — |

edodeck never loads these by itself. The build (`esbuild.config.mjs`) copies
the shipped ones to `dist/vendor/` without their READMEs. Licenses: see
`../THIRD-PARTY-LICENSES.md`.
