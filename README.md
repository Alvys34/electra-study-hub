# Mechanical & CNC Study Hub

A home page of interactive courses. Each course is its own app in `courses/<id>/`, and the hub page lists them all.

| Course | Folder | What it covers |
|---|---|---|
| ⚡ Circuit Analysis | `courses/electra/` | EMNG1001: 10 units with study sheets, hands-on 3D bench steps, practice and a free 3D lab, in-class Labs 1–9 (lesson + guided mode), theory final prep with a rectangular ⇄ polar trainer (`#/final`) and no-calculator practical lab test prep (`#/labtest`) |
| 📐 Blueprint Reading & Metrology | `courses/metrology/` | CRN-20405: rules, conversions, calipers, micrometers, height gage and protractors, with movable instruments, a 10-problem lab per module, and shop projects 1–9 (measure a random part on a drawing) |
| ∑ Mathematics for Engineering Technology I | `courses/math/` | MATH1160: 8 modules (chapters 1, 17, 6, 11) with lessons, hands-on tools (number line, synthetic division and the remainder theorem, exponent tiles, ac method), labs that read typed answers like `(2x - 1)(x + 3)` or `(-∞, 3]`, practice for every skill and a mixed practice test |

## Run it

```
npm install      # first time only
npm run dev      # open the address it prints (usually http://localhost:5173)
```

On Windows you can double-click `Start-Hub.bat` instead.

## Test it

```
npm test         # metrology labs and instruments, and the Circuit Analysis Labs 1–9, final prep and lab test prep content and numbers
```

## Publish it

Every push to `main` builds the site and publishes it to GitHub Pages (`.github/workflows/pages.yml`).
Turn it on once in the repo: **Settings → Pages → Source: GitHub Actions**.

`npm run build` makes the same site locally in `dist/`; `npm run preview` serves it.

## Offline copy

`npm run standalone:electra` writes `release/Circuit Analysis/Open Circuit Analysis.html` (Circuit Analysis), a single file with everything inlined
that opens without a server or internet. It includes Labs 1–9 and the exam prep; double-click it, or copy it to a phone.

## Layout

```
index.html            the hub page
hub/                  hub code; courses.js lists the courses shown on the hub
courses/<id>/         one folder per course, each with its own index.html, src/, docs/
shared/               code more than one course uses (seeded random numbers, lab progress)
vite.config.js        builds the hub and every course folder that has an index.html
```

To add a course, see [docs/ADDING_A_COURSE.md](docs/ADDING_A_COURSE.md).
