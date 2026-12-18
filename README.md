# Hopscotch

A daily word-chain puzzle. See [docs/mvp.md](docs/mvp.md) for the spec and [docs/features.md](docs/features.md) for the build plan.

TypeScript, built with Vite. The code lives in `src/`, and `public/` holds the puzzle files that are copied as-is.

## Run

```sh
npm install
npm run dev
```

Then open http://localhost:5173. `npm run build` type-checks and writes the site to `dist/`, and `npm run preview` serves that build.

## Test

```sh
npm test
```

Runs the `*.test.ts` files that sit beside the code they test, with Node's built-in test runner. Node runs the `.ts` files directly (Node 22.18+).

## Puzzles

One file per day in `public/puzzles/YYYY-MM/YYYY-MM-DD.json`, grouped by month (schema in [docs/mvp.md](docs/mvp.md) §5). Check them with:

```sh
npm run validate
```

## Deploy

Live at https://marcbhopalsingh.github.io/rungs/. Every push to `main` runs the tests and the puzzle check, then builds and publishes `dist/` to GitHub Pages (`.github/workflows/deploy.yml`). A failing test or puzzle blocks the deploy.

To roll back, `git revert` the bad commit and push.

## Adding puzzles

Add `public/puzzles/YYYY-MM/YYYY-MM-DD.json` (make the month folder if it's new), run `npm run validate`, and merge to `main`. The site picks today's file by the visitor's local date, so new days go live on their own without another deploy.

Keep at least 14 days scheduled ahead. A daily check (`.github/workflows/puzzles.yml`) runs `npm run validate` and GitHub emails you when it fails, which means the buffer has run short or a puzzle is broken.
