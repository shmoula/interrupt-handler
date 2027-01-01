# interrupt-handler

A small browser game: TypeScript, Vite, Vitest, ESLint, HTML canvas. It has to work with a mouse and keyboard at 1280×800 and by touch at 390×844.

## Checks

`node_modules/.bin/tsc --noEmit`, `node_modules/.bin/eslint .`, `node_modules/.bin/vitest run`, `node_modules/.bin/vite build`. All four must pass.

## Rules

- Keep game rules in plain functions, apart from drawing and input, so they can be tested without a browser.
- `src/main.ts` only starts the game and connects its parts. Lint stops it at 150 lines. Every screen, control and sound has its own file, and its own stylesheet if it needs one.
- What a key, tap, button or lost focus does is decided by a plain function with a test. The listener only passes the event on.
- One test file per feature, named after it, such as `tests/paddle.test.ts`. Tickets are built side by side, and a shared test file makes them clash.
- On a phone, from 360×640 up, no text or control overlaps another or wraps by accident. At 390×844 and 390×797 they start at least 88 px from the top, because iOS blurs what is closer once the game runs from the home screen, and can shift the page up after a turn.
- Pictures in the README or on a shop page never show a real level being played or solved. Make them from a demo level that runs on the game's own code and isn't in the built game.
- Never weaken, skip or delete a test to make it pass.
- No new packages without the owner's agreement.
- This repo is public. No names, email addresses, computer paths, passwords or keys.
- Commit messages follow Conventional Commits.

## Pull request messages

```
<type>(<scope>): <short, imperative summary>

### Changed
- <What changed from the user/developer perspective>

### Fixed
- <What bugs or issues were resolved>

### Why / Context
<A brief paragraph explaining the motivation behind this change.>

BREAKING CHANGE: <Describe any breaking changes here, or omit this line if none>
```

- `<type>` is a Conventional Commits type. `<scope>` is optional but preferred.
- Leave out `### Changed` or `### Fixed` when it has no items, and the `BREAKING CHANGE:` line when there are none.
- Keep the summary line imperative and under 72 characters.

## Agent skills

### Issue tracker

GitHub issues in this repo. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the root. See `docs/agents/domain.md`.
