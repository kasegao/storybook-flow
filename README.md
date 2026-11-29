# Storybook Flow

A viewer that lays out your Storybook stories as a screen-flow graph. Pick a story in the graph on the left and it is rendered on the right. When you press a button in the rendered screen and it navigates to another story, the selection in the graph follows.

It fills in what is hard to see in Storybook alone when stories are reviewed as wireframes: an overview of the screens and the flow between them. The stories themselves stay ordinary Storybook stories. The workflow of implementing Views first and reviewing them in Storybook is described in [kasegao/react-ui-architecture](https://github.com/kasegao/react-ui-architecture).

![The screen-flow graph on the left and the selected story on the right](docs/images/screenshot.png)

This project is not affiliated with or endorsed by Storybook.

## Requirements

- Storybook 10 with the Vite builder
- `@storybook/addon-links` 10
- Vite 8
- Node.js 22 or later

It has been verified with Storybook 10.6, `@storybook/react-vite` and Vite 8.4. The viewer only embeds the Storybook preview in an iframe, so it is expected to work with frameworks other than React, but that has not been verified.

## Installation

```sh
pnpm add -D @kasegao/storybook-flow
```

## Usage

### 1. Load it into the preview

Add one line to `.storybook/preview.ts`. This is where the viewer gets the list of stories and their links from.

```ts
import '@kasegao/storybook-flow/preview';
```

### 2. Write links between stories

Use this `linkTo` in place of the one from `@storybook/addon-links`. It is called the same way.

```ts
import { linkTo } from '@kasegao/storybook-flow/link';

export const Editing: Story = {
  args: { onSubmit: linkTo('Pages/Create API key', 'Created') },
};
```

The viewer draws arrows from the functions this `linkTo` returns, found in each story's `args`. Stories that use `linkTo` from `@storybook/addon-links` directly produce no arrows.

Do not pass a link to an action that cannot be triggered in that story. A link on the callback of a button behind an open dialog produces an arrow that cannot be followed. Links written in `meta.args` are inherited by every story, so override them with `fn()` in the stories where they do not apply.

### 3. Run

```sh
storybook dev -p 6006
storybook-flow dev          # http://localhost:6007
```

To serve it as static files, run `storybook-flow build` after building Storybook. The viewer is written to `storybook-static/flow/` and can be served from the same place as Storybook.

| Option                  | Description                                                                          |
| ----------------------- | ------------------------------------------------------------------------------------ |
| `--config <file>`       | Config file. Defaults to `flow.config.{ts,mts,js,mjs}` in the current directory      |
| `--storybook-url <url>` | Storybook URL. Defaults to `http://localhost:6006` for `dev` and to `..` for `build` |
| `--port <port>`         | Port for `dev`. Defaults to `6007`                                                   |
| `--out-dir <dir>`       | Output directory for `build`. Defaults to `storybook-static/flow`                    |

The selected story is kept in the `story` URL parameter, so sharing the URL opens the same story.

## Configuration

The config file is optional. Without it, a story's `title` is shown as the screen and its name as the variant.

```ts
// flow.config.ts
import { defineConfig } from '@kasegao/storybook-flow';

export default defineConfig({
  entry: 'API keys',
  classify: (story) => {
    const mobile = story.tags.includes('mobile');
    return {
      screen: story.title.replace(/\/(Desktop|Mobile)$/, ''),
      variant: story.name,
      hidden: story.tags.includes('play-fn'),
      facet: mobile ? 'Mobile' : 'Desktop',
      frame: mobile ? { width: 414, height: 896 } : undefined,
    };
  },
});
```

`classify` receives a story (`id`, `title`, `name`, `tags`, `links`) and returns its classification. `tags` includes the tags Storybook adds automatically, such as `play-fn` on stories that have a `play` function.

| Field     | Description                                                                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `screen`  | Screen name. Stories with the same name are grouped into one screen                                                                                  |
| `variant` | Display name within the screen                                                                                                                       |
| `hidden`  | Set to `true` to keep the story out of the graph                                                                                                     |
| `facet`   | A facet to switch between, such as desktop and mobile. When given, a switch appears and the graph is built only from the stories of the chosen facet |
| `frame`   | Width and height of the frame to render in. Without it, the story fills the right pane                                                               |

`globals` adds switches that set [Storybook globals](https://storybook.js.org/docs/essentials/toolbars-and-globals), such as the locale or the theme. The chosen values are passed to the rendered story and kept in the `globals` URL parameter. The first option is the default.

```ts
export default defineConfig({
  globals: [
    {
      key: 'locale',
      label: 'Language',
      options: [
        { value: 'ja', label: '日本語' },
        { value: 'en', label: 'English' },
      ],
    },
  ],
});
```

`entry` names the screen that is placed at the left edge of the graph and selected first. It defaults to the first screen in Storybook's order.

## Reading the graph

- Each screen is a card, with its variants listed inside.
- Arrows between screens are always shown.
- Arrows between stories are shown only for the selected story. The label is where the link sits in `args`, such as `revokeDialog.onConfirm`.
- The layout is computed from the graph every time. Coordinates are not stored.

## Limitations

- The preview-side code uses `__STORYBOOK_PREVIEW__`, an object the Storybook 10.6 preview exposes. It is not a public API, so a Storybook update may break it.
- The viewer does not know whether a link in `args` can actually be triggered in that story.
- After editing stories, reload the viewer to update the graph.
- The graph cannot be zoomed or panned.

## Development

The code layout is described in [ARCHITECTURE.md](ARCHITECTURE.md), design decisions in [docs/design-docs/](docs/design-docs/index.md), tests in [docs/TESTING.md](docs/TESTING.md), and the release process in [docs/RELEASE.md](docs/RELEASE.md).

```sh
pnpm install
pnpm storybook        # the viewer's Views: http://localhost:6016
pnpm dev              # the viewer: http://localhost:5173
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

`pnpm dev` embeds the Storybook at `STORYBOOK_URL` (default `http://localhost:6006`). Set `FLOW_CONFIG` to the path of a config file to use that config.

## License

[MIT](LICENSE)

The distributed viewer bundles React and [@kasegao/dads-ui](https://github.com/kasegao/dads-ui). The licenses of the bundled packages are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
