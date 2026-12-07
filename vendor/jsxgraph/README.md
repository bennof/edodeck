# Vendored JSXGraph

JSXGraph v1.14.3 (https://jsxgraph.org), copied from the official npm release
so pages work without a network connection. edodeck itself does not include
JSXGraph — the page includes it when it has plots. The build copies this
folder (without this README) to `dist/vendor/jsxgraph/`.

Files here:

- `jsxgraphcore.js` — defines the global `JXG`
- `jsxgraph.css`
- `LICENSE.MIT`, `LICENSE.LGPL` — JSXGraph is dual-licensed (MIT or
  LGPL-3.0-or-later); used here under the MIT license, both kept as shipped

To update: `npm pack jsxgraph@<version>`, unpack it, and copy
`package/distrib/{jsxgraphcore.js,jsxgraph.css}` and
`package/{LICENSE.MIT,LICENSE.LGPL}` into this folder.
