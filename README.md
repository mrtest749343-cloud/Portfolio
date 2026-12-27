# Portfolio

Astro (static) + Three.js. All content: [`content/`](content/README.md).

Requires Node.js ≥ 22.23.4.

```sh
npm install
npm run dev      # http://localhost:4321
npm test         # helper tests
npm run build    # validates content/, outputs dist/
```

Routes: `/` (creative), `/engineering/`, `/projects/<slug>/`, same under `/fr/`.

Deploy: push to GitHub, import the repo in Vercel (framework preset: Astro, no settings needed). Every push redeploys.

Code: `src/content.config.ts` (content schema), `src/components/` (sections, project logos, Volt), `src/scripts/` (scroll motion, menu, Volt), `src/three/` (hero scenes: `glass.js`, `circuit.js`), `src/styles/global.css`.

Design notes (why things look the way they do):
- Fonts: Unbounded (wide geometric, the futurist voice) + Instrument Sans on the 3D site; Chakra Petch (instrument-panel lettering) + IBM Plex Sans on /engineering.
- Motif: each section is a numbered sheet (large outlined number). Project logos are drawn like wiring-diagram symbols.
- Motion: words rise out of masks, rules draw, the timeline fills with reading progress, cards lean toward the cursor, the 3D scene spins with mouse movement. All of it is off under reduced motion.
- Performance: 3D starts after the page has loaded and is skipped with data saver or 2G; the blob wobbles in a shader; only the blob uses real refraction; resolution drops by itself on slow devices; 30 fps once the hero is gone; latin-only fonts, the two used on each page preloaded (`src/styles/fonts.js`).
- Volt (cursor guide + chat) is on the 3D site only; `mascot: true|false` per version in `content/profile.yaml`, texts in `content/mascot.yaml`.
