# Rungs

A daily word-chain puzzle. See [docs/mvp.md](docs/mvp.md) for the spec and [docs/features.md](docs/features.md) for the build plan.

Static site, no build step and no dependencies. Everything served lives in `public/`.

## Run

```sh
npm start
```

Then open http://localhost:8000. Any static file server pointed at `public/` works.

## Test

```sh
npm test
```

Runs the game-rule tests in `test/` with Node's built-in test runner (Node 22+).

## Puzzles

One file per day in `public/puzzles/YYYY-MM-DD.json` (schema in [docs/mvp.md](docs/mvp.md) §5). Check them with:

```sh
npm run validate
```

## Deploy

Live at https://marcbhopalsingh.github.io/rungs/. Every push to `main` runs the tests and the puzzle check, then publishes `public/` to GitHub Pages (`.github/workflows/deploy.yml`). A failing test or puzzle blocks the deploy.

To roll back, `git revert` the bad commit and push.

## Adding puzzles

Add `public/puzzles/YYYY-MM-DD.json`, run `npm run validate`, and merge to `main`. The site picks today's file by the visitor's local date, so new days go live on their own without another deploy.

Keep at least 14 days scheduled ahead. A daily check (`.github/workflows/puzzles.yml`) runs `npm run validate` and GitHub emails you when it fails, which means the buffer has run short or a puzzle is broken.
