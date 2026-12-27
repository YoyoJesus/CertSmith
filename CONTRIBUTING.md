# Contributing

Thanks for helping. By participating you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).

## Before you start

- Search existing issues and open PRs first. If a PR already covers your change, react, test it, or comment there rather than opening another.
- For a large feature, new dependency, or architectural change, open an issue and wait for the `accepted` label before building. Small fixes need no issue.
- Keep each PR to one problem. Unrelated refactors and second fixes go in their own PRs.
- Never commit a real attendee list, personal data, or `.env` file. Use synthetic fixtures.

## Setup

```sh
cd web
npm install
npm run dev
```

Use npm and the committed `package-lock.json`.

## Project rules

**Layout**

- The app lives in `web/`; run npm commands there.
- Shared browser code goes in `web/src/lib/`, routes in `web/src/routes/`.
- Certificate layouts live in `web/src/lib/templates/`. Each one implements the contract in `templates/types.ts`.
- The root `README.md` is canonical.

**Architecture**

- Target is Vercel Hobby, served as a static site. No server routes, database, or backend.
- Certificates compile in the browser with the Typst WASM compiler. Uploaded CSV files and logos never leave the browser.

**Privacy**

- Uploaded content is untrusted. Check size and format before use, and pass text to Typst only through the escaping helpers in `typst-escape.ts`.
- A logo reaches Typst only at a fixed path chosen by the app, never under the uploaded file name.
- `localStorage` is browser storage. Never describe it as server-side.
- Keep limits and privacy claims in sync across code, tests, and the README.

**Code**

- TypeScript and Svelte 5, matching existing code.
- Keep pure logic separate from browser APIs so it can be tested in Node.
- Test input boundaries, fallbacks, and failure paths.
- Dialogs: labeled, focus moved and trapped, Escape where safe, focus restored on close.

## Before opening a PR

From `web/`, all must pass:

```sh
npm test
npm run check
npm run lint
npm run build
```

On Windows, if `lint` flags files you did not touch (CRLF), run `npm run format` and commit only your files.

Work on a branch, never `main`. Commits are one-line [Conventional Commits](https://www.conventionalcommits.org/), with no body or footer:

```text
feat(templates): add a ribbon layout
fix: restore focus after closing dialog
docs!: replace the template contract
```

Allowed types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`. CI checks this; run it locally with `node .github/scripts/check-commit-messages.mjs main HEAD`.

In the PR, describe the outcome, link the related issue if there is one, and note privacy or deployment impact.

Show that it works: how you found the problem, what you checked, and what you saw. "Tests pass" alone is not enough. UI changes need before and after screenshots, uploaded to the PR and not committed.

## After you open it

Following the rules does not guarantee a merge. If your PR is closed, address the reason and comment there, or open a focused replacement that links the old one.

## AI attribution

Leave the template's `AI assistance: no` line if you wrote the PR yourself (for issues, enter `Not AI-generated`). AI agents add their own footer instead. CI checks for one or the other.
