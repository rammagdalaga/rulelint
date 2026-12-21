# RuleLint architecture and evaluation plan

The Chrome extension is the product. The initial worker has no host permissions. Future work adds user-authorized adapters and a side panel. Validate sender, origin and message schema before accepting page data. Treat DOM text as untrusted and keep deterministic validation available offline.

The backend currently serves a loopback health check. Before accepting private documents, authenticate clients, isolate workspaces and limit upload size, parsing time and decompression. Never execute document instructions. Keep source versions and locations with chunks so users can verify each citation.

Use SQLite locally. Compare BM25 and dense retrieval separately before combining ranks with reciprocal rank fusion. Abstain when evidence is insufficient. Keep rule candidates pending human approval. External inference requires explicit authorization and redaction. Keep provider keys on the backend and exclude sensitive content from logs. Defer multi-user storage and reranking until measurements justify them.

## Evaluation

Freeze synthetic guideline versions, queries and relevance judgments before tuning. Split by document family. Include ambiguous and unanswerable cases. Compare recall at 5, reciprocal rank, citation precision and correct abstention on the same held-out queries. Track deterministic rule precision and recall separately.

Record commit, hardware, corpus hash, model revision and seed. Measure cold startup separately from repeated warm queries. Publish sample counts, median and p95 latency, memory and failures. Retain raw results for comparisons.
