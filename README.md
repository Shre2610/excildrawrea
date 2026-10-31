# Excalidraw Clone (Reverse Engineered Recreation)

An authentic, fully featured recreation of [Excalidraw](https://excalidraw.com/), reverse-engineered and built from the ground up with **React 19**, **TypeScript**, **Rough.js**, **perfect-freehand**, and **Tailwind CSS**.

---

## ✨ Features

### 🎨 Hand-Drawn Aesthetics
- **Rough.js Canvas Engine**: Authentic hand-drawn sketch styles for rectangles, diamonds, ellipses, lines, arrows, and sticky notes.
- **Consistent Seeds**: Deterministic seed values for each element ensure drawings do not re-jitter across frames or zooms.
- **Pressure-Sensitive Freehand Strokes**: Smooth, variable-width strokes computed using `perfect-freehand`.
- **Excalidraw Typography**: Virgil and Excalifont styling with fallbacks (`Patrick Hand`, `Caveat`).

### 🛠️ Complete Tool Suite
- **Lock Tool (`Q`)**: Keep current drawing tool active after placing a shape.
- **Hand / Panning Tool (`H`)**: Pan around infinite canvas (also available via middle-click or Space+Drag).
- **Selection Tool (`V`, `1`)**: Single and box-marquee multi-selection, dragging, scaling, and rotating.
- **Rectangle (`R`, `2`)**: Customizable fill, stroke, roughness, and corner rounding.
- **Diamond (`D`, `3`)**: Flowchart decision nodes with hand-drawn hatching.
- **Ellipse (`O`, `4`)**: Circles and ovals with rough outlines.
- **Arrow (`A`, `5`)**: Connectors with directional rough arrowheads.
- **Line (`L`, `6`)**: Straight lines with customizable thickness and dash patterns.
- **Draw / Pencil (`P`, `7`)**: Freehand sketching with pressure simulation.
- **Text (`T`, `8`)**: Multiline text editing with customizable font family, font size, and text alignment.
- **Sticky Note (`S`, `9`)**: Post-it style notes with automatic text centering.
- **Eraser (`E`, `0`)**: Point-and-click or drag-to-delete elements.

### 📐 Transform & Canvas Engine
- **Infinite Pan & Zoom**: Smooth mouse wheel zooming (10% to 500%), pinch zoom, and pan offset navigation.
- **8 Resize Handles**: Corner and edge handles with aspect-ratio preserving logic.
- **Rotation Handle**: Top stem handle with real-time radian calculations and un-rotated collision detection.
- **Z-Ordering**: Send backward, bring forward, send to back, and bring to front.
- **Duplicate & Delete**: Instant cloning with offset (`Ctrl+D`), and removal (`Delete` / `Backspace`).
- **Undo / Redo Stack**: Multi-level history snapshotting (`Ctrl+Z`, `Ctrl+Y`).

### 🎛️ Properties Panel
- **Color Palettes**: Official Excalidraw stroke and background color swatches + HTML5 color picker.
- **Fill Styles**: Hachure, Cross-hatch, Solid, and Dots.
- **Stroke Width & Style**: Thin, Regular, Bold, Extra-Bold; Solid, Dashed, Dotted.
- **Roughness / Sloppiness**: Architect (clean), Artist (natural sketch), Cartoonist (wild).
- **Edges**: Sharp or Round.
- **Opacity Slider**: Real-time transparency adjustment (0% – 100%).

### 💾 File I/O & Export
- **Excalidraw JSON Schema**: Compatible `.excalidraw` file save and open.
- **Retina Image Export**: High-resolution PNG export (1x, 2x, 3x) with optional transparent background.
- **Local Storage Persistence**: Auto-saves drawings so progress is preserved across reloads.
- **Canvas Reset**: Instant canvas clearing with confirmation.

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or newer)
- npm or pnpm or yarn

### Installation
```bash
# Clone or navigate to the repository directory
cd rea

# Install dependencies
npm install

# Start development server
npm run dev
```

The app will be available at:
`http://localhost:5173/`

### Production Build
```bash
npm run build
npm run preview
```

---

## ⌨️ Keyboard Shortcuts

| Tool / Action | Shortcut |
| :--- | :--- |
| **Tool Lock** | `Q` |
| **Selection** | `V` or `1` |
| **Rectangle** | `R` or `2` |
| **Diamond** | `D` or `3` |
| **Ellipse** | `O` or `4` |
| **Arrow** | `A` or `5` |
| **Line** | `L` or `6` |
| **Draw / Pencil** | `P` or `7` |
| **Text** | `T` or `8` |
| **Sticky Note** | `S` or `9` |
| **Eraser** | `E` or `0` |
| **Hand (Panning)** | `H` or `Space + Drag` |
| **Undo / Redo** | `Ctrl + Z` / `Ctrl + Y` |
| **Select All** | `Ctrl + A` |
| **Duplicate** | `Ctrl + D` |
| **Delete** | `Backspace` or `Delete` |
| **Open File** | `Ctrl + O` |
| **Save File** | `Ctrl + S` |
| **Export Image** | `Ctrl + Shift + E` |
| **Toggle Grid** | `Ctrl + '` |
| **Help Menu** | `?` |

---

## 📂 Project Architecture

```
rea/
├── index.html                      # Virgil / Excalifont preloading and app mount
├── vite.config.ts                  # Vite + React + Tailwind v4 config
├── src/
│   ├── types.ts                    # Element schema, fill/stroke types, app state
│   ├── constants.ts                # Excalidraw color swatches, defaults, shortcuts
│   ├── index.css                   # Tailwind v4 directives and Virgil font rules
│   ├── utils/
│   │   ├── renderer.ts             # Rough.js shape rendering & perfect-freehand paths
│   │   ├── collision.ts            # Rotated hit testing, handle collision, marquee box
│   │   └── export.ts               # Retina PNG export & .excalidraw JSON import/export
│   ├── components/
│   │   ├── Canvas.tsx              # Interactive full-screen canvas (pan/zoom/draw/edit)
│   │   ├── Toolbar.tsx             # Floating top tool palette with lock toggle
│   │   ├── PropertiesPanel.tsx     # Contextual styling controls (colors, stroke, fill)
│   │   ├── TopLeftMenu.tsx         # Hamburger menu (file operations, canvas background)
│   │   ├── BottomLeftControls.tsx  # Zoom controls and undo/redo history buttons
│   │   ├── ExportModal.tsx         # Live preview & Retina PNG/JSON exporter
│   │   ├── HelpModal.tsx           # Keyboard shortcuts cheat sheet
│   │   └── WelcomeScreen.tsx       # Initial greeting banner with quick start buttons
│   ├── App.tsx                     # Top-level state coordinator & keyboard listener
│   └── main.tsx                    # React DOM root entry
```
