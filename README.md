# RuleLint

RuleLint is a Chrome extension for checking work against project guidelines. Upload work guidelines and search them offline in the side panel.

## Try the extension

1. Run `npm --prefix extension ci` and `npm --prefix extension run build` with Node 24.
2. Open `chrome://extensions`, enable Developer mode and choose Load unpacked. Select `extension/.output/chrome-mv3`.
3. Click RuleLint in the toolbar on an ordinary HTTP or HTTPS page. Select **Upload guide** and choose up to five TXT, Markdown, JSON, text PDF or DOCX files. Each file can be up to 5 MB. Use at most 80 pages per PDF and 160 passages across the batch. Scanned documents need OCR first.
4. Ask a question with terms from your guide. Check the cited file and location against **View guide**. Each passage has a local ID such as R01. A new batch replaces the previous one. **Remove guide** restores the sample. Extracted passages stay in local Chrome extension storage until replaced or removed. Use a trusted profile.
5. Try a guideline line like `Do not use "TBD".` on a page containing TBD. Open RuleLint or click **Recheck**. The checker looks for quoted forbidden phrases in the first 40,000 characters of readable top-frame text. Review partial matches yourself. Form controls, editable regions and restricted Chrome pages are outside this check. RuleLint never edits the page or sends the snapshot to a provider.

## Connect your own AI

For an external answer, run the following command in a private terminal from the repository root with uv installed. Stop any existing service on port 8000 first.

```sh
uv run --directory backend --locked python -m app.gateway
```

Enter your provider's trusted HTTPS chat completions URL including the full path, model ID and API key. Use an OpenAI-compatible endpoint that accepts bearer authorization. The gateway holds the key in memory, binds to 127.0.0.1 and issues a random code for this run. Keep that code private. Press Ctrl+C to end access.

After a local search, expand **Ask my AI**. Paste the session code and review the question and cited passages before clicking **Send to my provider**. The gateway forwards those excerpts and the question with instructions for returning exact quotes. Your provider's retention and billing policies apply. The extension checks returned quotes against the supplied sources.

If Chrome's on-device language model is already available, RuleLint asks it to compose a short answer from exact source sentences. The panel checks every quote against its clause. It falls back to matching clauses when generation fails or the model is unavailable. A matching quote can still be irrelevant. Review the cited rule before acting.

The sample guide has 12 robotics clauses. Try asking which verbs are allowed. Hybrid search combines keyword scoring with a small local latent projection. It can miss paraphrases.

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
