# Building arrows from what linkTo returns

## One definition of a transition

In stories used as wireframes, callbacks are given `linkTo` from `@storybook/addon-links` so that pressing a button navigates to another story. The viewer's arrows are built from the same thing. A separate definition for arrows would drift from what the buttons actually do.

## Wrapping linkTo

`linkTo` from `@storybook/addon-links` returns a function that closes over its target. The target cannot be read from outside.

`linkTo` from `@kasegao/storybook-flow/link` returns a function that takes the same arguments and behaves the same way, and attaches the target to it. The preview-side code (`src/lib/preview.ts`) walks each story's `args` looking for these functions, and uses the position within `args` as the label.

Alternatives that were considered and rejected:

- **Reading the source statically.** Calls to `linkTo` can be found with a regular expression. But when a link is stored in a variable and passed to several stories through a helper function, the source does not tell which story the link leaves from.
- **Declaring transitions in `parameters`.** The `linkTo` import would go away. But positions such as `'revokeDialog.onConfirm'` would be written as strings with no type checking, and the transition would be declared away from the callback.
- **Replacing `@storybook/addon-links` in the Storybook build config.** Story code would stay unchanged. But silently rewriting how an import resolves leads to failures that are hard to trace.

## Limits

### It uses Storybook internals

Getting the `args` of every story requires loading the story modules. The `index.json` that Storybook emits statically does not contain `args`.

The preview-side code uses `ready`, `loadStory`, `storyStoreValue`, `onSetCurrentStory` and `onUpdateGlobals` of `__STORYBOOK_PREVIEW__`. These are not a public API; they have been verified with Storybook 10.6. The parts that are used are collected in the `StorybookPreview` type in `src/lib/preview.ts`.

### It does not know whether a link can be triggered

The viewer turns every link in `args` into an arrow. It does not know whether the button that calls that callback can be pressed in that story.

Links written in `meta.args` are inherited by every story. In a story where a dialog is open, override the callbacks of the buttons behind it with `fn()`. The same goes for buttons that are not rendered in that state.

### Links to the story itself and to stories that are not shown

A link whose target is the story itself does not become an arrow. Neither do links to hidden stories or to stories of a facet that is not selected.
