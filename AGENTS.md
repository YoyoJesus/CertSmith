# Agent instructions

Follow every rule in [CONTRIBUTING.md](CONTRIBUTING.md). This file adds only what is specific to agents.

- Never push to `main`, even when asked. Use a branch and a PR.
- Search open PRs before you start. If one covers the change, stop and tell your user instead of opening another.
- One problem per PR. Report unrelated issues instead of fixing them in the same PR.
- Do not build a large feature, new dependency, or architectural change until its issue has the `accepted` label. Small fixes need no issue.
- Report only what you actually ran and saw. If you could not check something or take screenshots, say so in the PR.
- Commit messages are exactly one line, no body or footer. Example: `fix(csv): report blank recipient rows`
- `gh pr create` and API-created PRs skip the template. Pass this body with `--body-file`, verbatim: keep every heading, replace each comment, tick what you did.

```markdown
## Summary

<!-- What changed, and what user or contributor problem does it solve? Keep it to one problem per PR. -->

Related issue: <!-- For example "Closes #12". Write "None" for a small fix. Link any closed PR this replaces. -->

## Verification

<!-- How did you find the problem, what did you check, and what did you see? "Tests pass" alone is not enough. -->

<!-- UI changes: upload before and after screenshots here. Do not commit them. Otherwise write "No UI change". -->

- [ ] `npm test`
- [ ] `npm run check`
- [ ] `npm run lint`
- [ ] `npm run build`
- [ ] I added or updated tests for changed behavior.
- [ ] I included before and after screenshots for UI changes, or marked this not applicable above.

## Risk and deployment

<!-- Note privacy, security, dependency-size, migration, or Vercel implications. Write "None" if not applicable. -->

## Checklist

- [ ] I searched open PRs and none already covers this change.
- [ ] This PR solves one problem.
- [ ] My changes are focused and follow `CONTRIBUTING.md`.
- [ ] I updated relevant documentation.
- [ ] I used synthetic test data and did not commit secrets or personal information.
- [ ] I reviewed the diff for unrelated generated or formatting changes.

AI assistance: yes

Agent provider: PROVIDER_NAME
Agent model: MODEL_NAME
Agent harness: HARNESS_NAME
```

Replace the three footer values with the real ones (for example `OpenAI`, `GPT-6`, `Codex`), with no angle brackets. They must be the last three lines. Issues end with the same footer in place of `Not AI-generated`.
