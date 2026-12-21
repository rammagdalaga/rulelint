import { Matrix, SingularValueDecomposition } from "ml-matrix";
import rules from "../../data/synthetic-guidelines/robotics.json";

const stop = new Set(
  "a an the what how when where why which should can could i we do does did for is are to of in if and or my it at as on with from about that this after before rules rule explain give me please use set record label visible same".split(
    " ",
  ),
);
function tokens(value: string) {
  return (value.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter((word) => !stop.has(word))
    .map((word) => word.replace(/s$/, ""));
}
type GuideRules = typeof rules;
export function indexGuide(rules: GuideRules) {
  const documents = rules.map((rule) =>
    tokens([rule.title, rule.title, rule.text, rule.terms].join(" ")),
  );
  const frequency = new Map<string, number>();
  for (const doc of documents) {
    for (const term of new Set(doc))
      frequency.set(term, (frequency.get(term) ?? 0) + 1);
  }
  const average = documents.flat().length / documents.length || 1;
  function vector(words: string[]) {
    const counts = new Map<string, number>();
    for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1);
    for (const [word, count] of counts) {
      const idf = Math.log(
        (documents.length + 1) / ((frequency.get(word) ?? 0) + 0.5),
      );
      counts.set(
        word,
        (idf * count * 2.2) /
          (count + 1.2 * (0.25 + (0.75 * words.length) / average)),
      );
    }
    return counts;
  }
  const vectors = documents.map(vector);
  // Bound the projection while retaining every term in the sparse index.
  const vocabulary = Array.from(frequency.keys())
    .sort((a, b) => frequency.get(b)! - frequency.get(a)!)
    .slice(0, 512);
  const dimensions = Math.min(10, vocabulary.length, rules.length);
  function row(values: Map<string, number>) {
    return vocabulary.map((term) => values.get(term) ?? 0);
  }
  const basis = dimensions
    ? new SingularValueDecomposition(new Matrix(vectors.map(row)).transpose(), {
        autoTranspose: true,
      }).leftSingularVectors.subMatrixColumn(
        Array.from({ length: dimensions }, (_, i) => i),
      )
    : null;
  function project(values: Map<string, number>) {
    if (!basis) return [];
    const coords = Matrix.rowVector(row(values)).mmul(basis).to1DArray();
    const length = Math.hypot(...coords) || 1;
    return coords.map((value) => value / length);
  }
  const embeddings = vectors.map(project);
  function retrieve(question: string, hybrid = true) {
    const words = [...new Set(tokens(question.slice(0, 500)))];
    const ids = words.filter((word) => /^r\d+$/.test(word));
    if (ids.length)
      return rules.filter((rule) => ids.includes(rule.id.toLowerCase()));
    const known = words.filter((word) => frequency.has(word));
    if (!known.length || known.length / words.length < 0.35) return [];
    const query = project(vector(known));
    const hits = rules
      .map((rule, index) => {
        const lexical = known.reduce(
          (sum, word) => sum + (vectors[index]!.get(word) ?? 0),
          0,
        );
        const dense = query.reduce(
          (sum, value, i) => sum + value * embeddings[index]![i]!,
          0,
        );
        return { rule, lexical, dense, score: 0 };
      })
      .filter((hit) => hit.lexical > 0);
    for (const metric of (hybrid ? ["lexical", "dense"] : ["lexical"]) as (
      "dense" | "lexical"
    )[]) {
      hits
        .slice()
        .sort((a, b) => b[metric] - a[metric])
        .forEach((hit, rank) => {
          hit.score += 1 / (60 + rank + 1);
        });
    }
    return hits
      .sort((a, b) => b.score - a.score || b.lexical - a.lexical)
      .slice(0, 5)
      .map((hit) => hit.rule);
  }

  function answer(question: string, hybrid = true) {
    const results = retrieve(question, hybrid);
    const sources = results.slice(
      0,
      /\band\b|r\d+.*r\d+/i.test(question) ? 2 : 1,
    );
    return {
      sources,
      text:
        sources.map((rule) => rule.text).join(" ") ||
        "I couldn't find support for that in this guide.",
    };
  }
  return { retrieve, answer };
}
export const { retrieve, answer } = indexGuide(rules);
export { rules };
