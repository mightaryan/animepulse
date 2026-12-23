# AnimePulse

**AnimePulse** is a free, zero-sign-in 3D anime discovery, recommendation, live news, episode-ranking, streaming-locator, and genre-wise watch-scheduling web application built with React 19, TypeScript, Vite, Tailwind CSS v4, and Three.js.

## Features

- **3D Molten Orange Interface**: Interactive Three.js WebGL background (`TorusKnotGeometry` singularity, orbital rings, and starfield particles with a 3D-projected 2D canvas fallback), 3D spatial hero coverflow, and cursor-tracking holographic cards.
- **IMDb & Telemetry Deep Vault + Global Archive**: 59+ pre-seeded classic and underrated anime with IMDb scores, total viewer counts, Boom Peak curves, and lazy-loaded episode-wise rankings, plus live search/pagination across the global AniList archive.
- **Underrated Gems Discovery**: Dedicated filtering and scoring comparing critical quality against mainstream viewership.
- **What Should I Watch? (Oracle)**: Experience- and viewership-driven recommender using watcher completion rate, binge pull, mood, episode length, and platform availability.
- **Genre-Wise Watch Scheduler**: Local `localStorage`-persisted Mon–Sun weekly planner with automatic 7-day genre rotation, episode tracking, and `.ics` calendar export.
- **Side-by-Side Compare Arena**: Head-to-head telemetry comparison across any two anime.
- **In-App Illustrated Live News (10-Minute Sync)**: Live seasonal dispatches with key visuals and an in-app article reader modal (`NewsReaderModal`) with zero external redirects.
- **Direct Stream Locator**: One-click links to Crunchyroll, Netflix, Prime Video, JioHotstar, Hulu, HIDIVE, Disney+, and YouTube.

## Scripts

```bash
npm install
npm run dev      # Start local dev server
npm run build    # Type-check and build production bundle
npm run preview  # Preview production build
npm run lint     # Run oxlint
npx vitest run   # Run unit tests
```
