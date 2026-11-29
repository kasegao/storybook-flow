# Design decisions

The decisions in this tool that had real alternatives, and the reasons behind them.

| Document                                     | Content                                                                                                                    |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| [preview-embedding.md](preview-embedding.md) | Why stories are rendered in an iframe and messaged over a custom `postMessage` protocol. How incoming messages are checked |
| [link-extraction.md](link-extraction.md)     | Why arrows are built from what `linkTo` returns, and the limits of that                                                    |
| [runtime-config.md](runtime-config.md)       | Why the viewer ships prebuilt and only the config is loaded at runtime                                                     |
