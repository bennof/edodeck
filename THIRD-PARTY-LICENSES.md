# Third-party licenses

edodeck itself is released under the [MIT License](LICENSE). This file lists
the third-party software that comes with it or is used to build it.

| Software | Version | License | How it is used |
|---|---|---|---|
| [KaTeX](https://katex.org) | 0.18.4 | MIT | shipped unchanged in `dist/vendor/katex/` (copy in `vendor/katex/`); the page includes it explicitly |
| [JSXGraph](https://jsxgraph.org) | 1.14.3 | MIT or LGPL-3.0-or-later, used under MIT | shipped unchanged in `dist/vendor/jsxgraph/` (copy in `vendor/jsxgraph/`); the page includes it explicitly |
| [esbuild](https://esbuild.github.io) | 0.28.2 | MIT | build tool only, not shipped |
| [TypeScript](https://www.typescriptlang.org) | 7.0.2 | Apache-2.0 | build tool only, not shipped |
| [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) | 2.0.4 | MIT | tests only (reference for edodeck's own QR encoder, in `vendor/qrcode-generator/`), not shipped |

`edodeck.global.js`, `edodeck.esm.js` and `edodeck.css` contain no third-party
code; the QR codes of the print view come from edodeck's own encoder
(`src/features/qr.ts`).

## External services

Not software that is shipped, but contacted at runtime when a presentation
uses the feature:

- **YouTube** (`.yt-embed`): preview images from `img.youtube.com`, the player
  from `www.youtube.com/embed/…` (loaded only on tap, or when an
  auto-playing slide is shown). YouTube's own terms apply.

## KaTeX — MIT License

```
The MIT License (MIT)

Copyright (c) 2013-2020 Khan Academy and other contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## JSXGraph — MIT License

JSXGraph is dual-licensed under the MIT License and the GNU Lesser General
Public License v3.0 or later; edodeck ships it under the MIT License. Both
license texts are included as shipped in `dist/vendor/jsxgraph/LICENSE.MIT` and
`dist/vendor/jsxgraph/LICENSE.LGPL`.

```
Copyright (C) 2008-2012

        Matthias Ehmann
        Michael Gerhaeuser
        Carsten Miller
        Bianca Valentin
        Alfred Wassermann
        Peter Wilfahrt

  Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

  The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

  THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
