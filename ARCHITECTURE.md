# Architecture

A map of the code layout and the dependency rules. The reasons behind the decisions are in [docs/design-docs/](docs/design-docs/index.md). The viewer's screen follows the structure of [kasegao/react-ui-architecture](https://github.com/kasegao/react-ui-architecture).

## Overview

The viewer embeds Storybook's `iframe.html` in an iframe. It receives the list of stories and their links from the preview inside the iframe over `postMessage`.

```
User's Storybook (iframe)                      Viewer
  src/lib/preview.ts  ── graph, navigate ──▶   src/api/previewClient.ts
  src/lib/link.ts     ◀── requestGraph, select, setGlobals ──
```

- The preview sends `ready` once it can take requests. When the viewer answers with `requestGraph`, the preview loads every story, finds the links in their `args`, and returns them in `graph`.
- When a `linkTo` callback is called in the rendered screen, the preview sends `navigate`. The viewer selects the target story and tells the preview to switch with `select`.
- The user's config (`flow.config.ts`) contains functions, so it is not part of the prebuilt viewer. The CLI bundles it into `flow.config.js`, which the viewer loads at runtime.

## Directory layout

```
src/
  lib/                 Code loaded from the user's Storybook and config file
    protocol.ts          Types of the messages between the preview and the viewer
    link.ts              linkTo that carries its target
    preview.ts           Sends the list of stories and links to the viewer
    config.ts            Config types and defineConfig
    index.ts
  api/                 Everything that talks to the outside of the viewer
    previewClient.ts     postMessage with the preview
    runtimeConfig.ts     Loads flow.config.js
  app/                 Global CSS
  cli/                 The storybook-flow command
    index.ts             dev and build
    runtimeConfigPlugin.ts Builds the content of flow.config.js
    serve.ts             Static file server for dev
  features/flow/       The viewer's screen
    FlowViewModel.ts
    FlowView.tsx
    FlowGraphParts.tsx   Renders the graph. Card layout and arrow coordinates are computed here
    FlowView.stories.tsx
    flow.logic.ts        Builds the graph from the stories, resolves link targets, and so on
    useFlow.ts
    FlowPage.tsx         Reflects the selected story in the URL
  architecture.test.ts Checks the dependency rules
  storyLinks.test.ts   Checks the targets of linkTo in stories
  docs.test.ts         Checks relative links in the documentation
  main.tsx
build/                 Vite plugins used only at build time
  thirdPartyLicenses.ts  Emits the license texts of the bundled packages
```

## The five roles of a screen

| Role      | File                                 | Responsibility                                                  | May depend on                  |
| --------- | ------------------------------------ | --------------------------------------------------------------- | ------------------------------ |
| ViewModel | `FlowViewModel.ts`                   | Types of the state and actions the View needs                   | Nothing                        |
| View      | `FlowView.tsx`, `FlowGraphParts.tsx` | Takes the ViewModel as props and renders the UI                 | ViewModel, `@kasegao/dads-ui`  |
| Logic     | `flow.logic.ts`                      | Pure functions that do not depend on React                      | ViewModel, types in `src/lib/` |
| Hook      | `useFlow.ts`                         | Talks to the preview and manages state. Assembles the ViewModel | ViewModel, Logic, `src/api/`   |
| Page      | `FlowPage.tsx`                       | Connects the Hook and the View. Reads and writes the URL        | Hook, View                     |

Decisions specific to this repository when applying react-ui-architecture:

- `postMessage` with the preview is treated as the API client. Hook tests stand in for the preview by dispatching messages on `window`.
- Graph coordinates and curves concern appearance rather than content, so they are computed on the View side (`FlowGraphParts.tsx`). Which screens, stories and arrows to show is decided by Logic.
- The iframe element belongs to the View. The ViewModel's `preview.onMount` hands the element to the Hook so it can send messages.
- There is no router. The Hook reports the selected story through `onSelect`, and the Page reflects it in the URL.

## Rules checked mechanically

| Rule                                                                                                                        | Check                                                                             |
| --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `*View.tsx` and `*Parts.tsx` do not import Hooks, Logic, `src/api/` or `src/lib/`                                           | `src/architecture.test.ts`                                                        |
| `src/lib/` does not import React or anything outside `src/lib/`                                                             | `src/architecture.test.ts`                                                        |
| Style values are given as token names                                                                                       | `strictTokens` and `strictPropertyValues` in `panda.config.ts` (`pnpm typecheck`) |
| The targets of `linkTo` in stories exist                                                                                    | `src/storyLinks.test.ts`                                                          |
| Every story passes the accessibility check                                                                                  | `pnpm test:storybook`                                                             |
| Relative links in the documentation point to existing files, and every document under `docs/` is reachable from `AGENTS.md` | `src/docs.test.ts`                                                                |

## Build output

`pnpm build` writes two things to `dist/`:

- `dist/lib/` and `dist/cli/`: the library and the CLI, compiled with `tsc`
- `dist/viewer/`: the viewer, built with Vite. The CLI serves or copies it as is. It also contains the license texts of the bundled packages (`THIRD-PARTY-LICENSES.txt`)
