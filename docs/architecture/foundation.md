# RuleLint architecture and evaluation plan

The Chrome extension is the product. The panel imports and indexes documents locally. It uses activeTab and scripting for a read-only snapshot of the selected page. Page data stays local. Treat DOM text and imported passages as untrusted data.

The backend serves a health check and an optional authenticated provider gateway. The gateway receives a question and up to two passages after the user reviews them and requests external inference. The user configures the destination in the terminal. Each launch generates a fresh local session code. The provider key stays in the server process.

Use SQLite locally. Compare BM25 and dense retrieval separately before combining ranks with reciprocal rank fusion. Abstain when evidence is insufficient. Keep rule candidates pending human approval. External inference requires explicit authorization and redaction. Keep provider keys on the backend and exclude sensitive content from logs. Defer multi-user storage and reranking until measurements justify them.

## Evaluation

Freeze synthetic guideline versions, queries and relevance judgments before tuning. Split by document family. Include ambiguous and unanswerable cases. Compare recall at 5, reciprocal rank, citation precision and correct abstention on the same held-out queries. Track deterministic rule precision and recall separately.

Record commit, hardware, corpus hash, model revision and seed. Measure cold startup separately from repeated warm queries. Publish sample counts, median and p95 latency, memory and failures. Retain raw results for comparisons.
