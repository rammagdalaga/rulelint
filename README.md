# RuleLint

RuleLint is a Chrome extension for checking work against project guidelines. Upload work guidelines and search them offline in the side panel.

## Try the extension

1. Run `npm --prefix extension ci` and `npm --prefix extension run build` with Node 24.
2. Open `chrome://extensions`, enable Developer mode and choose Load unpacked. Select `extension/.output/chrome-mv3`.
3. Click RuleLint in the toolbar. Open the arrow next to RuleLint and select **Upload documents**. Choose files, a ZIP of supported documents or a folder. Use TXT, Markdown, JSON, text PDF or DOCX. Folder import skips unsupported files. ZIP import rejects nested archives, unsupported formats and unsafe paths.
4. Ask questions in **Questions**. Use **View guides** to search passages, switch the active guide or remove it. RuleLint remembers up to ten guides in local browser storage. Each import creates a separate guide. Only the active guide supplies evidence for answers. Switching guides clears the in-panel conversation. The session code stays in memory until cleared or the panel closes.
5. Try a guideline line like `Do not use "TBD".` on a page containing TBD. Open RuleLint or click **Recheck**. The checker looks for quoted forbidden phrases in the first 40,000 characters of readable top-frame text. Review partial matches yourself. Form controls, editable regions and restricted Chrome pages are outside this check. RuleLint never edits the page or sends the snapshot to a provider.

## Import limits and local memory

Each guide can contain up to 30 documents, 5 MB per input, 15 MB total and 160 passages. PDFs require selectable text and at most 80 pages. The importer checks for common prompt injection phrases. These checks can miss disguised instructions or flag benign examples. Review source passages before sharing them. Imported text is stored in your local Chrome profile. Removing a guide clears its saved passages. Your provider controls any excerpts already sent.

## Connect your own AI

For an external answer, run the following command in a private terminal from the repository root with uv installed. Stop any existing service on port 8000 first.

```sh
uv run --directory backend --locked python -m app.gateway
```

Enter your provider's trusted HTTPS chat completions URL including the full path, model ID and API key. Use an OpenAI-compatible endpoint that accepts bearer authorization. The gateway holds the key in memory, binds to 127.0.0.1 and issues a random code for this run. Keep that code private. Press Ctrl+C to end access.

Open **API settings** from the RuleLint menu and paste the session code. Return to questions, search, expand **Ask my AI** and review the question and cited passages before clicking **Send to my provider**. The gateway forwards those excerpts and the question with instructions for returning exact quotes. Your provider's retention and billing policies apply. The extension checks returned quotes against the supplied sources.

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
