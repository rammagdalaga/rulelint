# RAG EXPERIMENTS

The frozen synthetic guide has 12 rules with human-readable keywords. Each split has six queries covering direct lookup, paraphrases, two-clause questions, exceptions and unsupported requests. The same corpus serves both splits. Each query must return exactly the labeled citation set and include the expected substring. The runner counts relevant clauses present in the first five hits separately.

BM25 and the hybrid both matched 6/6 development and 6/6 held-out cases, with all six expected citations per split in the top five. This small sample shows no ranking advantage. Generation quality is outside this score.

Hybrid ranking uses ten latent dimensions from an SVD of weighted clause vectors. Fuse cosine and BM25 ranks over lexical hits with k=60. The projection uses only the bundled guide. Queries without shared vocabulary cannot match. Compare against a pretrained encoder on a larger dataset before choosing a production index.
