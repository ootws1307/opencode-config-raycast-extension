# OpenCode Config for Raycast

A [Raycast](https://raycast.com) extension to edit your [OpenCode](https://opencode.ai) configuration with forms instead of hand-written JSON: global settings, the terminal interface (TUI) and every project. Switch between config presets in one step, and see at a glance which settings are outdated.

![Settings of a project, with outdated settings flagged](extension/media/outdated-settings.png)

The extension itself, with its full description, commands and screenshots, is in [`extension/`](extension/README.md).

## Repository layout

| Folder       | What it holds                                                                       |
| ------------ | ----------------------------------------------------------------------------------- |
| `extension/` | The Raycast extension, exactly as it is submitted to the Raycast Store.             |
| `test/`      | Unit tests for the extension's logic. They stay here and are not sent to the Store. |

## Development

Run the extension in Raycast:

```bash
cd extension
npm install
npm run dev
```

Run the tests and type-check them, from the repository root:

```bash
npm install
npm test
npm run typecheck
```

The tests use the extension's own dependencies, so install them in `extension/` first.

Publish to the Raycast Store from `extension/` only, so the tests stay out of the submission:

```bash
cd extension
npm run lint
npm run publish
```

## License

[MIT](LICENSE)
