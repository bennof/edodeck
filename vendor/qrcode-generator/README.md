# Vendored qrcode-generator

qrcode-generator v2.0.4 (https://github.com/kazuhikoarase/qrcode-generator),
`dist/qrcode.mjs` from the official npm release, unchanged.

**Tests only.** edodeck has its own QR Code encoder (`src/features/qr.ts`);
`tests/qr.test.mjs` checks it against this reference encoder. Nothing from
here is bundled or copied to `dist/`.

- `qrcode.mjs` — ES module, default export `qrcode(typeNumber, errorCorrectionLevel)`
- `LICENSE` — MIT (the copyright notice is also in the file header)

To update: `npm pack qrcode-generator@<version>`, unpack it, and copy
`package/dist/qrcode.mjs` into this folder.
