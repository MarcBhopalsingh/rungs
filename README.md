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
