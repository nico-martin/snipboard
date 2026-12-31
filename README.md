# Snipboard

Chrome 114+ extension built with Vite and Manifest V3.

1. Run `npm ci` and `npm run build` using Node.js 22.12+.
2. Open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select `dist/`.
3. Pin Snipboard from Chrome's Extensions menu.

Click the toolbar icon, drag across the visible page in any direction, then release. Paste the PNG with **⌘V** or **Ctrl+V**. Press **Escape** or click the icon again to cancel.

Use a secure page (HTTPS or localhost) for clipboard access. Chrome blocks extensions on internal pages and the Chrome Web Store.

Capture and cropping happen locally. The extension requests temporary access to the current tab when clicked and writes the crop to the clipboard. It doesn't save or upload screenshots.

For development, run `npm run dev` to rebuild on changes, then reload the extension in `chrome://extensions`.
