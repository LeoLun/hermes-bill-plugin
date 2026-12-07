# Repository Guidelines

## Project Structure

- `__init__.py` registers the `bill_manage` Agent tool. `plugin.yaml` declares the plugin, and `skills/bill-manager/SKILL.md` documents parsing and classification rules.
- `bill_store.py` validates records, stores them in SQLite, and computes summaries on the Hermes server. `dashboard/plugin_api.py` exposes read-only FastAPI routes and is declared in `dashboard/manifest.json`.
- `desktop/plugin.js` contains the React views, charts, and styles. It reads dashboard data through the active gateway’s `ctx.rest`. `tests/` covers storage, API responses, and plugin registration.

## Development Commands

Run these commands from the repository root:

```sh
python3 -m unittest discover -s tests -v
node --check desktop/plugin.js
```

The first runs the Python suite. The second checks Desktop JavaScript syntax. For an end-to-end smoke test, install and enable the Agent half on the `hermes serve` host and the Desktop half in Hermes Desktop. Add a fictional bill through `bill_manage`, then refresh the 账单 page for the matching month.

## Coding Style

Use four spaces, `snake_case`, and type annotations for Python functions. Match the Desktop file’s two-space indentation, single quotes, `camelCase` helpers, and `PascalCase` components. Preserve existing JSON field names and Chinese-facing labels when editing shared interfaces. Store money in integer cents and use `Asia/Shanghai` for transaction dates and month boundaries.

## UI and Chart Requirements

Before any UI design or implementation, install and read the [Vercel-inspired design guide](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/vercel/DESIGN.md) as `DESIGN.md` in the repository root. If it is missing, run:

```sh
curl -fL https://raw.githubusercontent.com/VoltAgent/awesome-design-md/main/design-md/vercel/DESIGN.md -o DESIGN.md
```

All charts must follow the [dot-matrix chart reference](docs/dot-matrix-charts-v3.html). Use evenly spaced round dots for data marks. Fill areas, bars, pie sectors, and rings with grid dots, and trace line series with dots snapped to the grid. Reuse `Dot` and `DOT_PITCH` in `desktop/plugin.js`. The HTML reference governs chart marks.

## Testing Guidelines

Use `unittest.TestCase` in `tests/test_*.py` and name test methods `test_<behavior>`. Install FastAPI and `httpx` in your test environment to exercise API tests, which can skip when FastAPI imports are unavailable. Use fictional records and temporary SQLite paths or a temporary `HERMES_BILL_DATA_DIR`. Cover regressions in validation, import deduplication, and month boundaries when changing those behaviors. Keep real ledger data out of commits.

## Commits and Pull Requests

Recent commits use `feat:` with a short Chinese summary, such as `feat: 优化时区效果`. In pull requests, describe the behavior change, list the checks you ran, link related issues when available, and include screenshots for visible Desktop changes.
