# RuleLint

RuleLint is a Chrome extension for checking work against project guidelines. This development build loads a Manifest V3 worker and exposes a separate FastAPI health check. Guideline retrieval, validation and AI assistance are planned.

## Local development

Use Node 24 with npm, Python 3.14 and uv 0.11.24. From the repository root run these commands in order.

```sh
uv sync --directory backend --locked
npm --prefix extension ci
cd extension
npx playwright install chromium --no-shell
cd ..
python scripts/verification/check.py
npm --prefix extension audit
uv run --directory backend --locked pip-audit
```

On Linux, install Chromium system libraries with `npx playwright install-deps chromium` inside extension/. With Make installed, use `make setup`, `make verify` and `make audit`.

Load `extension/.output/chrome-mv3` as an unpacked extension in Chrome developer mode. Inspect the service worker to check startup. The build has no popup or page access.

Run `uv run --directory backend --locked uvicorn app.main:app --reload` or `docker compose up --build`. GET http://127.0.0.1:8000/health returns `{"status":"ok"}`. Compose reads the optional port from .env.

See [architecture and risks](docs/architecture/foundation.md) and [progress](docs/progress/MASTER_STATUS.md).
