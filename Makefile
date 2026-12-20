.PHONY: setup verify audit
setup:
	uv sync --directory backend --locked
	npm --prefix extension ci
	cd extension && npx playwright install chromium --no-shell

verify:
	python scripts/verification/check.py

audit:
	npm --prefix extension audit
	uv run --directory backend --locked pip-audit
