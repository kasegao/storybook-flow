# Testing

| Target                                                              | How                                                                                               | Command               |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------- |
| Logic (`flow.logic.ts`)                                             | Pure functions tested with Vitest                                                                 | `pnpm test:unit`      |
| Hook (`useFlow.ts`)                                                 | ViewModel transitions tested with Vitest and `renderHook`                                         | `pnpm test:unit`      |
| View (`FlowView.tsx`)                                               | Each story is rendered in a real browser, running its `play` function and the accessibility check | `pnpm test:storybook` |
| CLI (`src/cli/`)                                                    | The function that builds the content of `flow.config.js`                                          | `pnpm test:unit`      |
| Dependency rules, links between stories, links in the documentation | Checks that read the source                                                                       | `pnpm test:unit`      |

`pnpm test` runs both `test:unit` and `test:storybook`. `test:storybook` needs Playwright's Chromium; install it with `pnpm exec playwright install chromium`.

## Hook tests

Hook tests stand in for the preview by dispatching `message` events on `window` whose source is the `contentWindow` of a jsdom iframe. Messages from the viewer to the preview are verified by replacing `contentWindow.postMessage`. Only ViewModel values and sent messages are verified; no DOM is rendered.

## What is not covered by automated tests

Behavior with a real Storybook embedded is not covered, because the preview-side code (`src/lib/preview.ts`) uses Storybook internals. After updating Storybook or changing the messages exchanged with the preview, check the following in a project that uses the viewer:

- The graph shows screens and arrows
- Selecting a story in the graph renders it on the right
- Navigating to another story with a button in the rendered screen moves the selection in the graph
- The output of `storybook-flow build` behaves the same when served statically
