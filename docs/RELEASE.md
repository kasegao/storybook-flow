# CI and release

## CI

`.github/workflows/ci.yml` runs lint, typecheck, tests and the build on pull requests that are not drafts. After adding a workflow or changing a `uses:`, run `gh actions-lock` and commit `.github/workflows/actions.lock`.

`.github/dependabot.yml` opens weekly update pull requests for npm packages and GitHub Actions. Packages that are released together (Storybook, Panda CSS, Vitest, React) are grouped into one pull request each.

## Release

The package is published to npm as `@kasegao/storybook-flow`.

1. Bump `version` in `package.json` and describe the changes in `CHANGELOG.md`.
2. Merge to `main`.
3. Push a tag `vX.Y.Z` that matches `version`.

`.github/workflows/publish.yml` runs lint, typecheck, tests and the build, then stages the version with `npm stage publish` using npm trusted publishing (OIDC); no npm token is stored in the repository. Approve the staged version from the "Staged Packages" tab on npmjs.com, or with `npm stage approve <stage-id>`. Approval requires 2FA.

The published files are `dist/`, `LICENSES/` and `THIRD_PARTY_NOTICES.md`, as listed in `files` in `package.json`, plus `README.md`, `LICENSE` and `package.json`, which npm always includes. Check them with `npm pack --dry-run`.
