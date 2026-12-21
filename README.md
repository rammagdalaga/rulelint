# RuleLint

RuleLint is a Chrome extension for checking work against project guidelines. This preview searches 12 synthetic robotics clauses in the side panel. The extension works offline without the backend or a provider key.

## Try the extension

1. Run `npm --prefix extension ci` and `npm --prefix extension run build` with Node 24.
2. Open `chrome://extensions`, enable Developer mode and choose Load unpacked. Select `extension/.output/chrome-mv3`.
3. Click RuleLint in the Extensions menu. Ask “What if the hand is hidden?” and compare the R06 result with View guide. Try R99 to check the missing evidence response.

If Chrome's on-device language model is already available, RuleLint asks it to compose a short answer from exact source sentences. The panel checks every quote against its clause. It falls back to matching clauses when generation fails or the model is unavailable. A matching quote can still be irrelevant. Review the cited rule before acting.

The preview reads the bundled guide only. Document uploads, page monitoring and annotation validation remain future work.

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

Run `npm --prefix extension test -- --reporter=verbose --disableConsoleIntercept` for retrieval results. Rebuild the sample documents with `uv run --directory backend python ../scripts/setup/samples.py`.

Run `uv run --directory backend --locked uvicorn app.main:app --reload` or `docker compose up --build`. GET http://127.0.0.1:8000/health returns `{"status":"ok"}`. Compose reads the optional port from .env.

See [architecture and risks](docs/architecture/foundation.md) and [progress](docs/progress/MASTER_STATUS.md).
