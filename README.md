# Tiptap Pagination Editor (A4 Layout)

A production-ready implementation of a rich text editor (Tiptap) featuring precise A4 pagination, visual page breaks, and print optimization.

## 🚀 Project Overview

The goal was to build an editor that feels like Microsoft Word or Google Docs but runs on the web using a modern block-based editor engine (ProseMirror/Tiptap). The core challenge is that the web has a continuous DOM, while physical documents have fixed page heights.

### Key Features
*   **Exact A4 Dimensions**: Content lives in a visual A4 container (794px × 1122px).
*   **Split View Pagination**: Editing feels continuous, but pages are visually separated.
*   **Sync Editing**: Seamless typing across page boundaries (no splitting of nodes).
*   **Long Block Handling**: Large paragraphs or tables that span pages are visually marked with a dashed line but flow naturally.
*   **Print Optimization**: "Cmd+P" generates a clean, paginated PDF matching the screen layout exactly.
*   **Performance**: Debounced measurement loop ensures the editor remains responsive (200ms update cycle).

## 🛠 Technical Approach

### 1. Zero-Dependency Measurement System
Instead of relying on heavy layout engines or canvas interactions, we use a robust **DOM Measurement Strategy**.
*   **Measure**: We iterate through top-level blocks in the editor (P, H1, Table, etc.) and record their height (`offsetHeight`) and position (`offsetTop`).
*   **Calculate**: A pure function (`calculatePageBreaks`) iterates these measurements and determines where the accumulative height exceeds the correct "content height" of an A4 page (minus margins).
*   **Project**: We identify two types of breaks:
    *   **Gaps**: When a block barely overflows, we "push" it to the next page. This is rendered using a **ProseMirror Decoration** that adds a large top-margin to the pushed block.
    *   **Visual Breaks**: When a block is taller than a page, we "flow" it. We calculate exactly where the page line cuts through the block and render an absolute positioned `div` (dashed line) over the editor.

### 2. Single Source of Truth
Pagination state is **derived** data. We never mistakenly "set" a page number on a document node. The page structure is calculated on every significant edit (`onUpdate`, `resize`, paste). This ensures the pagination never gets out of sync with the content.

### 3. Visual Overlay Strategy
Why not split the ProseMirror nodes?
*   **Splitting Nodes is Dangerous**: It breaks standard editing behavior (selection, history, merging).
*   **Our Solution**: We keep the document as one continuous stream. We use CSS and Absolute Positioning to *simulate* the look of pages behind the text.
    *   **Background Layer**: Renders white A4 rectangles.
    *   **Editor Layer**: Renders the text.
    *   **Overlay Layer**: Renders dashed lines for internal page breaks.

## ⚠️ Trade-offs & Limitations

1.  **Block-Level Precision**: Measurements are done at the block level (Paragraph, Heading). If a single line of text wraps, we detect the height change of the *paragraph*, but we don't calculate "lines" individually. This is sufficient for 99% of document editing needs.
2.  **Table Breaking**: We treat tables as "Long Blocks". We do not aggressively split table rows across pages physically (header repetition) in the DOM, though the visual break indicator will show correctly inside the table.
3.  **Performance cost**: Measuring DOM (`offsetHeight`) forces a browser reflow. We mitigate this with **Debouncing (200ms)** and careful batching, but extremely large documents (500+ pages) might need `IntersectionObserver` optimization in a V2.

## 🤖 Future Improvements (V2)

*   **Virtualized Pages**: Only render and measure pages currently in the viewport to support infinite-length documents.
*   **Smart Table Splitting**: Implement a ProseMirror plugin to physically split large tables into two `<table>` nodes with repeated headers for true print parity.
*   **Canvas/PDF Export**: Integrate `jspdf` or `react-pdf` for clients who need exact binary generation without using the browser print dialogue.

## 💻 Setup & Run

### Prerequisites
*   Node.js v18+
*   npm

### Installation
```bash
git clone <repo>
cd tiptap-pagination-editor
npm install
```

### Development
```bash
npm run dev
# Open http://localhost:3000/editor
```

### Production Build
```bash
npm run build
npm start
```

---
*Built with Next.js 14 (App Router), TypeScript, Tailwind CSS, and Tiptap.*
