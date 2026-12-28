# FOLIOVERSE

![React 19](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)
![TypeScript 7](https://img.shields.io/badge/TypeScript-7.0-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Templates 206](https://img.shields.io/badge/Templates-206-1E40AF?style=flat-square)

FOLIOVERSE is a free and open-source document creation platform for building resumes, multi-page CVs, and cover letters directly in the browser.

- [Project Introduction](#project-introduction)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Installation & Setup](#installation--setup)
- [Project Structure](#project-structure)
- [Privacy & Data Storage](#privacy--data-storage)
- [Known Limitations](#known-limitations)
- [Creator](#creator)

## Project Introduction

Creating clean, well-formatted application documents often involves paying for subscription builders, uploading personal details to third-party servers, or fighting fragile word-processor layouts. FOLIOVERSE solves this by providing a focused, frontend-only workspace where documents are structured once, styled consistently, previewed live on real page dimensions, and exported without accounts, paywalls, or backend dependencies.

FOLIOVERSE is created by **Anurag Chaudhary**.

## Key Features

- **Resume Builder**: Structured editing for single- or multi-page resumes with live preview, rich text formatting, and drag-and-drop section ordering.
- **CV Builder**: Dedicated multi-page CV workflow with running headers, footers, page numbers, and manual page breaks.
- **Cover Letter Studio**: Focused editor with optional styling and contact-detail matching to pair cover letters with a resume.
- **206 Professional Templates**:
  - **150 Resume templates** across 9 categories (ATS Friendly, Minimal & Clean, Professional, Corporate, Modern, Creative, Academic, Executive, Fresher & Student).
  - **20 CV templates** designed for extended academic and professional records.
  - **36 Cover Letter templates** across 9 categories (ATS Friendly, Minimal, Professional, Corporate, Modern, Creative, Executive, Academic, Entry-Level).
- **Design Customization**: Configure typography, colors, spacing, borders, columns, margins, and paper sizes (A4, US Letter, Legal, Custom). Add, rename, hide, duplicate, or reorder sections; crop profile photos and logos; and draw or upload signatures.
- **Document Management & Autosave**: Search, sort, filter, duplicate, rename, and delete documents in **My Documents**. Changes save automatically to IndexedDB with emergency draft recovery, storage-failure alerts, and manual retry controls.
- **PDF Export & Browser Printing**: Export selectable-text vector PDFs with page-range selection and clickable links via `pdf-lib`, or use the browser-native **Print / Save as PDF** portal for 1:1 web-font rendering.
- **JSON Backup & Restoration**: Export full JSON backups and restore them with validation (legacy `FOLIOFORGE` backup files are also accepted).
- **Help & Guide and FAQ**: Built-in documentation featuring 11 help categories, 35 searchable FAQs, and 11 step-by-step guides.

## Technology Stack

Dependencies verified from `package.json` and active source imports:

| Layer | Technology |
| --- | --- |
| UI Framework | React 19 (`react`, `react-dom`) |
| Language | TypeScript (`^7.0.2`) |
| Build Tool & Dev Server | Vite 8 (`@vitejs/plugin-react`) |
| Styling | Tailwind CSS 4 (`@tailwindcss/vite`) |
| State Management | Zustand (`^5.1.1`) |
| Local Persistence | Dexie (`^4.4.7`) on top of IndexedDB |
| PDF Generation | `pdf-lib` (`^1.17.1`) |
| Drag and Drop | `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` |
| Icons | `lucide-react` |
| Test Runner | `tsx` + Node.js built-in test runner (`node:test`) |

## Installation & Setup

### Prerequisites

- **Node.js** (tested with v22)
- **npm** (included with Node.js)

### Clone Repository

```bash
git clone <repository-url>
cd folioverse
```

### Install Dependencies

```bash
npm install
```

### Start Development Server

```bash
npm run dev
```

Vite serves the application locally at `http://localhost:3000`.

### Production Build

```bash
npm run build
```

To preview the compiled production bundle locally:

```bash
npm run preview
```

### Additional Verified Commands

```bash
# Run TypeScript type checking
npm run lint

# Run unit tests
npx tsx --test src/utils/documentUtils.test.ts src/utils/draftRecovery.test.ts src/data/templates.test.ts src/data/helpContent.test.ts src/engine/pdfExporter.test.ts

# Remove build output
npm run clean
```

## Project Structure

```text
folioverse/
├── index.html                  # App entry HTML, SEO metadata, and structured data
├── package.json                # Dependencies and npm scripts
├── tsconfig.json               # TypeScript configuration
├── vite.config.ts              # Vite build and plugin configuration
├── public/                     # Static assets (og-image.png, og-image.svg, robots.txt)
└── src/
    ├── App.tsx                 # Route handling, lazy page loading, and metadata sync
    ├── main.tsx                # React root bootstrap
    ├── index.css               # Tailwind CSS entry, print rules, and motion styles
    ├── components/             # Shell layout, renderer, print portal, modals, rich text editor
    │   └── editor/             # Modular editor panels (Content, Design, Media, Page Setup)
    ├── data/                   # 206 template definitions, presets, sample data, and help content
    ├── db/                     # Dexie IndexedDB schema and storage configuration
    ├── engine/                 # Template engine, rich text PDF layout, validation, PDF exporter
    ├── pages/                  # Route views (Home, Templates, Studio, Documents, Help, About, 404)
    ├── store/                  # Zustand state store
    ├── types/                  # Shared TypeScript interfaces for documents, templates, and routes
    └── utils/                  # Document helpers, routing, JSON import/export, draft recovery
```

## Privacy & Data Storage

- **Frontend-only architecture**: FOLIOVERSE runs entirely in the browser with no backend server, user authentication, tracking analytics, or external API calls for document data.
- **Local IndexedDB storage**: Documents, uploaded photos, signatures, and preferences are stored locally in the browser's IndexedDB database (`folioforge-local-db`, retained under its original identifier so existing users keep their saved documents).
- **Autosave & draft recovery**: Edits persist automatically to IndexedDB with monotonic timestamps and emergency draft recovery snapshots to reduce the risk of losing work after unexpected interruptions.
- **Backups & device transfer**: Clearing browser site data deletes locally stored documents. Export JSON backups regularly from **My Documents** to keep external copies or move documents between browsers and devices.

## Known Limitations

- **Vector PDF fonts**: Client-side vector PDF export (`pdf-lib`) uses standard non-embedded PDF fonts to produce compact, selectable-text files. If exact browser web-font rendering is important for your selected template, use the **Print / Save as PDF** workflow instead.
- **Browser printing consistency**: Final print pagination and font fidelity depend on browser print engines (Chromium-based browsers generally offer the most predictable PDF output).
- **Hash-based static routing**: Application routes use hash URLs (for example, `#/templates` and `#/documents`) so the app can be hosted as a static SPA without server rewrite rules.

## Creator

FOLIOVERSE is designed and built by **Anurag Chaudhary**.
