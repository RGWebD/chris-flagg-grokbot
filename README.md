# Flagg Studio — The Living Archive of Christopher D. Flagg

A museum-grade personal artist studio and family legacy web app for **Christopher D. “Chris” Flagg, FASLA** (`@flagggallery`), gifted by his nephew Reese.

Live site (GitHub Pages from `docs/`): [https://rgwebd.github.io/chris-flagg-grokbot/](https://rgwebd.github.io/chris-flagg-grokbot/)

## What it holds

- Pre-loaded watercolor, pen-and-ink, studio, and family photographs from Chris’s real archive
- Chris’s Studio Mode and a quieter Family Keepsake Mode for Rebecca and Jeff
- Living gallery with categories, search, lightbox, **Frame in Studio**, and pigment swatches drawn from each painting
- Sketchbook journals with file attachments and in-browser voice memos
- Travel sketchbooks and family trips
- A 42+ prompt legacy interview book, letters, voice capsules, and a print stylesheet
- IndexedDB persistence plus one-click JSON archive export and import

## Local development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
```

Vite writes the static site to `docs/` with `base: './'` so GitHub Pages can serve it from this repository.
