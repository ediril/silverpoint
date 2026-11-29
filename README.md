# Silverpoint

A web app that helps artists draw portraits from a reference photo: fit a Loomis head construction to the face, then print the construction lines to draw over.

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
3. **Head construction** (Loomis method) - Turn on *Show Construction*, then click *Auto-place* to detect the face and fit the construction to it, or fit it by hand. Either way, fine-tune with the handles:
   - drag the blue cross at the lower left of the ball to move it, the blue square to resize, the white knob to tilt; dragging anywhere else pans the photo
   - red diamond between the brows to turn/nod the head
   - orange handle to the base of the nose, yellow handle to the chin, purple handles to the eye corners, nose wing and mouth corner
   - *Steps* builds the construction up: Ball → Planes → Thirds → Features
   - *Labels* names the lines and writes the fitted proportions on screen (measurements aren't printed): everything is in eye widths (E): the red numbers are the thirds along the center line (hairline → brow → nose → chin), the eyes are measured below the brow and the mouth below the nose
4. **Outlines** - an edge view of the photo
5. **Print** - Prints the construction in light gray; the *Photo* and *Lines* sliders set how strongly the photo and the construction show, from nothing to full (previewed on screen)

Auto-place uses [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) in the browser. The first time it runs it downloads the runtime (~14 MB, jsDelivr) and the face model (~4 MB, Google); the photo itself never leaves the browser.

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
