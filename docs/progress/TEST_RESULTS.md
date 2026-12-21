# TEST RESULTS

The Chromium test imports the synthetic PDF and DOCX, searches Markdown after reload, checks a simulated provider response, rejects malformed uploads and removes the guide. It imports a ZIP and a folder, blocks a prompt injection sample and verifies guide selection after reload. A fixture tests extraction and DOM preservation. The FastAPI tests cover authentication, routing overrides and request size. A separate Chromium smoke test reached the real loopback gateway with a stub upstream. Live provider billing and interactive toolbar gestures were outside automated testing.
