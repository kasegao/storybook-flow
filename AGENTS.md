# AGENTS.md

A viewer that lays out Storybook stories as a screen-flow graph.

## Where to look

| Topic                                                                                 | Document                                                                       |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Usage, configuration, how to run                                                      | [README.md](README.md)                                                         |
| Overview, the five roles of a screen, dependency rules, directory layout              | [ARCHITECTURE.md](ARCHITECTURE.md)                                             |
| Kinds of tests, what they cover, commands                                             | [docs/TESTING.md](docs/TESTING.md)                                             |
| CI and the release process                                                            | [docs/RELEASE.md](docs/RELEASE.md)                                             |
| Why stories are rendered in an iframe and messaged over a custom postMessage protocol | [docs/design-docs/preview-embedding.md](docs/design-docs/preview-embedding.md) |
| Why arrows are built from linkTo, and the limits of that                              | [docs/design-docs/link-extraction.md](docs/design-docs/link-extraction.md)     |
| Why the config is loaded at runtime                                                   | [docs/design-docs/runtime-config.md](docs/design-docs/runtime-config.md)       |

## Rules

- The viewer's screen is split into `XxxViewModel.ts`, `XxxView.tsx`, `xxx.logic.ts`, `useXxx.ts` and `XxxPage.tsx`.
- When changing the screen, change the ViewModel types first.
- `*View.tsx` and `*Parts.tsx` depend only on the ViewModel, `@kasegao/dads-ui`, and `*Parts.tsx` of the same screen.
- `src/lib/` is loaded into the user's Storybook. It does not import React or anything outside `src/lib/`. `src/lib/` and `src/cli/` are compiled with `tsc`, so relative imports there carry the `.ts` extension.
- When changing the messages exchanged with the preview, change the types in `src/lib/protocol.ts` first.
- Styles are written in the same file as the View, using token names. Values outside the tokens are wrapped in brackets, like `'[40px]'`.
- When a ViewModel state is added, add the matching story.
- Dependency versions are pinned exactly.
- Code, comments, documentation and user-facing text are written in English.

## Commands to run after a change

- Always: `pnpm lint`, `pnpm typecheck`, `pnpm test`
- To try it from a consuming project: `pnpm build`. Consumers use `dist/`.

## Keeping the documentation up to date

- When a design or rule changes, update the matching document in the same change.
- Record user-visible changes in `CHANGELOG.md`.
- When a document is added, add a row to the table above. `src/docs.test.ts` checks for broken relative links and that every document under `docs/` is in the table.
