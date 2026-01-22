# Sketch Helper App — Specification for Claude Code

## Overview

Build a web app that helps artists sketch images onto paper by overlaying a labeled grid and providing image processing aids (edge detection, value simplification, contrast adjustment). The user loads an image, views it with a grid overlay, and uses the aids to better see shapes and forms while drawing.

## Tech Stack

- **Build tool:** Vite
- **Language:** JavaScript (not TypeScript)
- **Framework:** React
- **UI Components:** Mantine (latest v7)
- **Rendering:** HTML Canvas API
- **No backend** — all processing happens client-side

## Project Structure

```
sketch-helper/
├── index.html
├── vite.config.js
├── package.json
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── components/
│   │   ├── Canvas.jsx          # Main canvas rendering
│   │   ├── ControlPanel.jsx    # Right sidebar with all controls
│   │   ├── GridControls.jsx    # Grid visibility, detail level
│   │   ├── EdgeControls.jsx    # Edge detection settings
│   │   ├── ValueControls.jsx   # Value simplification settings
│   │   └── ContrastControls.jsx
│   ├── hooks/
│   │   ├── useImageLoader.js   # Handle file upload, store image data
│   │   ├── usePanZoom.js       # Pan/zoom state and handlers
│   │   └── useImageProcessing.js # Edge detection, posterize, contrast
│   └── utils/
│       ├── gridUtils.js        # Grid geometry, label generation
│       └── imageProcessing.js  # Pixel manipulation functions
```

## Core Features

### 1. Image Loading

- Drag-drop zone OR file picker button (accept JPG, PNG, WebP)
- On load, fit image to canvas view
- Store original ImageData for non-destructive processing
- Show placeholder/instructions when no image loaded

### 2. Grid System

**Grid area calculation:**
- Grid covers a centered square region within the image
- `S = min(imageWidth, imageHeight)`
- Grid area: `left = (W - S) / 2`, `top = (H - S) / 2`, `size = S`
- Area outside the grid square is dimmed (semi-transparent dark overlay)

**Detail levels:**

| Level | Cells | Line Weight |
|-------|-------|-------------|
| 0     | 4×4   | 3px         |
| 1     | 8×8   | 2px         |
| 2     | 16×16 | 1px         |

**Grid labels:**
- Level 0: Columns A-D, Rows 1-4 → cell label "B3"
- Level 1: Subdivides each Level 0 cell into 2×2, subcells labeled a-d (reading order: top-left, top-right, bottom-left, bottom-right) → "B3-c"
- Level 2: Subdivides each Level 1 cell into 2×2, subcells labeled 1-4 (same order) → "B3-c-2"

**Label rendering:**
- Draw label at top-left corner inside each cell
- Font size scales with cell size (readable but not dominant)
- Semi-transparent (0.7 opacity)
- When at Level 1+, still draw Level 0 boundaries with thick lines
- When at Level 2, draw Level 0 (thick) + Level 1 (medium) + Level 2 (thin)

**Grid controls:**
- Toggle: Show/hide grid
- Slider: Grid opacity (0.3 to 1.0)
- Segmented control: Detail level (0 / 1 / 2)

### 3. Pan and Zoom

- Mouse wheel: zoom in/out (centered on cursor position)
- Click and drag: pan the view
- "Fit to View" button: reset zoom/pan to show entire image
- Zoom range: 0.25x to 4x
- Grid moves with image (they are locked together)

### 4. Image Aids

**Edge Detection:**
- Sobel filter implementation
- Convert to grayscale → apply Sobel X and Y → compute magnitude → threshold to binary → optional dilation
- Controls:
  - Toggle: Show/hide edges
  - Slider: Threshold (0-255, default 50) — higher = fewer edges
  - Slider: Thickness (1-5px, default 1) — dilation amount
- Render as black lines overlaid on image

**Value Simplification (Posterize):**
- Convert RGB to HSL, quantize L (lightness) into N bands, convert back
- Controls:
  - Toggle: Show/hide effect
  - Slider: Steps (3-10, default 5)
  - Slider: Blend (0-100%, default 100%) — mix with original
- Helps artist see major value shapes

**Contrast Adjustment:**
- Simple contrast formula: `((pixel - 128) * contrast) + 128`
- Controls:
  - Slider: Contrast (0.5 to 2.0, default 1.0)
- Applied before other effects

### 5. Canvas Rendering Order

Render in this order (bottom to top):
1. Original image (transformed by active aids)
2. Edge overlay (if enabled)
3. Dim overlay on non-grid margins
4. Grid lines
5. Grid labels

### 6. UI Layout

```
┌────────────────────────────────────────────────────────────────┐
│ HEADER: [Logo/Title]     [Upload Image]         [Fit to View] │
├───────────────────────────────────────────┬────────────────────┤
│                                           │                    │
│                                           │  GRID              │
│                                           │  [x] Show Grid     │
│                                           │  Opacity ━━━━━━    │
│          CANVAS                           │  Level [0][1][2]   │
│          (main workspace)                 │                    │
│                                           │  ─────────────     │
│                                           │  EDGES             │
│                                           │  [x] Show Edges    │
│                                           │  Threshold ━━━━    │
│                                           │  Thickness ━━━━    │
│                                           │                    │
│                                           │  ─────────────     │
│                                           │  VALUES            │
│                                           │  [x] Show          │
│                                           │  Steps ━━━━━━━━    │
│                                           │  Blend ━━━━━━━━    │
│                                           │                    │
│                                           │  ─────────────     │
│                                           │  CONTRAST          │
│                                           │  Amount ━━━━━━━    │
│                                           │                    │
└───────────────────────────────────────────┴────────────────────┘
```

- Canvas takes remaining space (flex-grow)
- Control panel is fixed width (~280px)
- Use Mantine's AppShell or simple flex layout
- Use Mantine components: Switch, Slider, SegmentedControl, FileButton, Button, Stack, Paper, Text

### 7. Responsive Behavior

- Minimum supported width: 900px
- Below that, show message suggesting desktop use
- Canvas resizes with window (re-render on resize)

## Implementation Notes

**Canvas sizing:**
- Canvas element should fill its container
- Track container size with ResizeObserver
- Re-render when size changes
- Store transform state (pan offset, zoom level) separately from image data

**Image processing performance:**
- Process on an offscreen canvas
- Cache processed results (edge map, posterized image)
- Recompute only when relevant slider changes
- Use requestAnimationFrame for smooth rendering

**State management:**
- React useState/useReducer is sufficient
- No need for external state library
- Consider useLocalStorage (Mantine hook) to persist settings between sessions

**Grid label font:**
- Use a monospace or clean sans-serif font
- White text with black outline (or vice versa) for visibility on any background
- Or: semi-transparent background behind label text

## What NOT to Build (Out of Scope)

- Grid rotation or repositioning
- Paper size selection
- Export/download functionality
- Mobile/touch support
- Undo/redo
- Multiple images
- Backend/server

## Getting Started Commands

```bash
npm create vite@latest sketch-helper -- --template react
cd sketch-helper
npm install @mantine/core @mantine/hooks @emotion/react
npm run dev
```

## Acceptance Criteria

1. User can upload an image and see it displayed on canvas
2. Grid overlay appears with correct 4×4 Level 0 labels (A1-D4)
3. User can switch detail levels and see subdivided grid with hierarchical labels
4. User can pan (drag) and zoom (scroll) the canvas
5. Edge detection toggle works with adjustable threshold and thickness
6. Value simplification toggle works with adjustable steps and blend
7. Contrast slider affects image appearance
8. "Fit to View" resets the viewport
9. All controls use Mantine components and look cohesive
10. No console errors, smooth 60fps interaction
