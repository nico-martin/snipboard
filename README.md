<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/snipboard-icon@dark.png">
    <img src="assets/brand/snipboard-icon@logo.png" width="300" alt="Snipboard">
  </picture>
</h1>

Drag to copy part of a web page to your clipboard as a PNG. Paste it straight into a message, document, or bug report.

![A chart selected on a dashboard and copied to the clipboard](assets/store/snipboard-promo@marquee.jpg)

## Capture an area

Click the toolbar icon, drag across the visible page in any direction, then release. Paste the PNG with **⌘V** or **Ctrl+V**. Press **Escape** or click the icon again to cancel.

To capture a hover state, right-click the Snipboard icon and choose **Capture in 5 seconds**. Hover over the element while the toolbar badge counts down. When the view freezes, drag over the area you want to copy. Escape cancels the countdown or selection.

Use a secure page (HTTPS or localhost) for clipboard access. Chrome blocks extensions on internal pages and the Chrome Web Store.

Capture and cropping happen locally. The extension requests temporary access to the current tab when clicked and writes the crop to the clipboard. It doesn't save or upload screenshots.

## Install

[Install Snipboard from the Chrome Web Store](https://chromewebstore.google.com/detail/fpnmidbgpfjdoelloelenfpelmjcmmjf), then pin it from Chrome’s Extensions menu.

### Build from source

Snipboard is a Chrome 114+ extension built with Vite and Manifest V3.

1. Run `npm ci` and `npm run build` using Node.js 22.12+.
2. Open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select `dist/`.
3. Pin Snipboard from Chrome's Extensions menu.

For development, run `npm run dev` to rebuild on changes, then reload the extension in `chrome://extensions`.
