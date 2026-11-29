# Shipping the viewer prebuilt and loading the config at runtime

## The viewer ships prebuilt

The viewer's screen is built with React, Panda CSS and `@kasegao/dads-ui`. The package contains the prebuilt files with these bundled in (`dist/viewer/`).

Building the viewer in the consuming project would require Panda CSS configuration and code generation there. Shipping it prebuilt means users only need Storybook and Vite, and it works in projects that do not use React.

No fonts are bundled. Bundling Noto Sans JP in two weights would add about 14 MB to the package. The viewer is displayed with whichever font from the design system's font stack is available in the user's environment.

## The config is a separate module

`classify` in the config (`flow.config.ts`) is a function. It cannot be passed as a JSON-like value, so it cannot be injected into the prebuilt viewer afterwards.

The CLI bundles the config and the Storybook URL into a single ES module, `flow.config.js`. The viewer loads it with a dynamic import at startup (`src/api/runtimeConfig.ts`).

- `storybook-flow build` copies the viewer to the output directory and writes `flow.config.js` next to it.
- `storybook-flow dev` writes `flow.config.js` to `node_modules/.cache/storybook-flow/` and serves it together with the viewer. It watches the config file and rewrites the output when it changes.

The config is bundled with Vite, which transforms a config written in TypeScript. That is why Vite is a peer dependency.

## The Storybook URL

The default for `build` is `..`. The viewer is written to `storybook-static/flow/` and embeds the Storybook one directory up. Because the URL is relative, it keeps working when the path it is served from changes.
