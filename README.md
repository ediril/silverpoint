# Sketch Helper

A web app that helps artists sketch images onto paper by overlaying a labeled grid and providing image processing aids.

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

Then open http://localhost:5173 in your browser.

### Viewing on Mobile

To view the app on your phone or tablet:

```bash
npm run dev -- --host
```

This exposes the server on your local network. Connect your mobile device to the same Wi-Fi network, then open the Network URL shown in the terminal (e.g., `http://192.168.1.xxx:5173/`).

## Usage

1. **Upload an image** - Click "Upload Image" or drag-and-drop a JPG, PNG, or WebP file
2. **Navigate** - Scroll to zoom, drag to pan, click "Fit to View" to reset
3. **Use the grid** - Toggle visibility, adjust opacity, and switch detail levels (4x4, 8x8, 16x16)
4. **Apply image aids**:
   - **Edges** - Sobel edge detection to see outlines
   - **Values** - Simplify tones into fewer steps
   - **Contrast** - Enhance or reduce contrast

## Grid Labels

- Level 0: A0 through D3 (4x4 grid)
- Level 1: Subdivides into a-d (e.g., B3-c)
- Level 2: Further subdivides into 1-4 (e.g., B3-c-2)

## Build for Production

```bash
npm run build
```

Output will be in the `dist/` folder.

## Deploy to Shared Hosting (No npm on Server)

This is a static Vite build. You only need `npm` on your computer (or CI) to build; your shared hosting just serves the generated files.

1. Build locally:

```bash
npm ci
npm run build
```

2. Upload the *contents* of `dist/` to your hosting web root (often `public_html/`) or to a subfolder (e.g. `public_html/sketch-helper/`).

3. Visit your site URL. You should see `index.html` load and the app work with no Node/npm on the server.

To publish updates: re-run `npm run build` and re-upload `dist/` (especially `dist/assets/`).
