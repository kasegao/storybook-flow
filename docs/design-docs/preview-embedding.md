# Rendering stories in an iframe and messaging over postMessage

## Embedding Storybook's iframe.html

The viewer does not render stories itself. It embeds the `iframe.html` served by Storybook in an iframe.

- The Storybook configuration (decorators, global CSS, build settings) applies as is. The viewer does not have to reproduce the user's build setup.
- Changing the width of the iframe makes media queries evaluate against that width. A mobile-width story can be rendered in a frame of the size given by `frame` in the config.
- Rendering needs no framework-specific code.

Reloading the iframe on every story switch is slow on a dev server. The iframe is loaded once, and after that the viewer tells the preview to switch.

## Not using Storybook's channel

The Storybook manager and preview communicate through a mechanism called the channel. The viewer does not use it. It sends its own messages, defined in `src/lib/protocol.ts`, over `postMessage`.

In development mode, the channel in Storybook 10.6 checks the origin of the sender and whether it is a registered iframe. The viewer can run on a different origin from Storybook and is not the manager, so it is subject to those checks. The format of channel messages is not a published specification either.

There are six messages.

| Direction        | type           | Meaning                                                                            |
| ---------------- | -------------- | ---------------------------------------------------------------------------------- |
| Preview → viewer | `ready`        | The preview can take requests                                                      |
| Preview → viewer | `graph`        | The `id`, `title`, `name` and `tags` of every story, and the links found in `args` |
| Preview → viewer | `navigate`     | A `linkTo` callback was called in the rendered screen                              |
| Viewer → preview | `requestGraph` | Asks for `graph`                                                                   |
| Viewer → preview | `select`       | Switches the story being shown                                                     |
| Viewer → preview | `setGlobals`   | Sets Storybook globals, such as the locale                                         |

Loading every story takes time, so the preview does it only when it receives `requestGraph`. When Storybook is opened on its own, the only cost is listening for messages and sending `ready`.

## Checking incoming messages

- The viewer handles only messages that come from the `contentWindow` of the iframe it embedded.
- The preview handles only messages that come from `window.parent`.
- The viewer sends to the preview with Storybook's origin as the target origin.
- The preview sends to its parent with `*` as the target origin, because it has no reliable way to know the origin of the page that embeds it.

What is sent with `*` is the `id`, `title`, `name` and `tags` of the stories, and the links between them. The values of `args` themselves are not sent. For a public Storybook, everything except the links is already available to anyone in `index.json`.

A page that embeds the preview can only switch the story being shown, set Storybook globals, and ask for every story to be loaded.
