# CGPA Studio

A free CGPA calculator and target planner for Nigerian students: **v2.0.3**, the merged successor of the original CGPA-Studio and Nextgpa projects (Nextgpa was an empty stub; this repo is the canonical one).

**Planned domain:** https://cgpa.husli.online *(to be attached in Vercel at import: see Deploy below)*

## Features

- **Semester-by-semester calculator**: courses, credit units, and results entered by grade letter (A–F) or score % (0–100); switching modes keeps your results in step.
- **Nigerian 5.0 scale (NUC) by default, 4.0 scale option**: A=5/70+, B=4/60+, C=3/50+, D=2/45+, E=1/40+, F=0 (4.0 variant has no E).
- **Semester GPA + cumulative CGPA**, live as you type, with optional previous-CGPA carry-in.
- **Class of degree** (First Class 4.50+, 2:1 3.50+, 2:2 2.40+, Third 1.50+, Pass 1.00+) and distance to the next boundary.
- **Target CGPA planner**: enter the CGPA you want and the semesters/units remaining; it tells you the average GPA you must hold, whether it is already secured or no longer reachable, and your highest/lowest possible CGPA.
- **Grade-needed checker**: for one outstanding course, the minimum grade needed to hit a desired semester GPA.
- **Export & share**: PNG result card (1080×1350, drawn locally: no CDN), Web Share with download fallback, CSV export, print view.
- **Saved on your device**: entries persist in localStorage; clearly labelled sample data on first run.
- **Installable PWA, works offline**: manifest, icons, service worker; install button hides after install and on iOS.
- **Liquid Glass UI**, dark/light themes with AA contrast, responsive, SEO/OG/JSON-LD, Privacy & Terms pages.
- **Honest maths**: rows with no units/result are ignored (not zeroed); bands are labelled as the widely used ones and students are told to confirm with their school.

## Tech

Static site, no build step, no dependencies, no backend. `calc.js` is a pure calculation core shared by the page and the Node test suite; `app.js` is the UI.

```
index.html  style.css  app.js  calc.js  site.js  sw.js  manifest.webmanifest
privacy.html  terms.html  vercel.json  robots.txt  sitemap.xml
icons/  assets/img/og-image.png  tests/calc.test.js
```

## Verify

```bash
node --check calc.js && node --check app.js && node --check sw.js
node tests/calc.test.js   # 57 hand-worked maths checks
```

## Deploy

Vercel (Git-linked): import this repo, framework preset **Other**, no build command, output = repo root. Attach the domain `cgpa.husli.online`. `vercel.json` provides clean URLs (`/privacy`, `/terms`) and headers.

## Privacy

Everything runs in the browser; course entries never leave the device. See `/privacy`.

---

A Husli Online tool by Martin Onyisi.
