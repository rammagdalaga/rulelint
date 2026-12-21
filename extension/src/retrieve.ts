import { Matrix, SingularValueDecomposition } from "ml-matrix";
import rules from "../../data/synthetic-guidelines/robotics.json";

const stop = new Set(
  "a an the what how when where why which should can could i we do does did for is are to of in if and or my it at as on with from about that this after before rules rule explain give me please use set record label visible same".split(
    " ",
  ),
);
function tokens(value: string) {
  return (value.toLowerCase().match(/[a-z0-9]+/g) ?? [])
    .filter((word) => !stop.has(word))
    .map((word) => word.replace(/s$/, ""));
}
const documents = rules.map((rule) =>
  tokens([rule.title, rule.title, rule.text, rule.terms].join(" ")),
);
const vocabulary = [...new Set(documents.flat())];
const average = documents.flat().length / documents.length;
const idf = vocabulary.map((term) =>
  Math.log(
    (documents.length + 1) /
      (documents.filter((doc) => doc.includes(term)).length + 0.5),
  ),
);
function vector(words: string[]) {
  return vocabulary.map((term, index) => {
    const count = words.filter((word) => word === term).length;
    return (
      (idf[index]! * count * 2.2) /
      (count + 1.2 * (0.25 + (0.75 * words.length) / average))
    );
  });
}
const vectors = documents.map(vector);
const basis = new SingularValueDecomposition(
  new Matrix(vectors).transpose(),
).leftSingularVectors.subMatrixColumn([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
function project(values: number[]): number[] {
  const coordinates = Matrix.rowVector(values).mmul(basis).to1DArray();
  const length = Math.hypot(...coordinates) || 1;
  return coordinates.map((value) => value / length);
}
const embeddings = vectors.map(project);
export function retrieve(question: string, hybrid = true) {
  const words = [...new Set(tokens(question.slice(0, 500)))];
  const ids = words.filter((word) => /^r\d+$/.test(word));
  if (ids.length)
    return rules.filter((rule) => ids.includes(rule.id.toLowerCase()));
  const known = words.filter((word) => vocabulary.includes(word));
  if (!known.length || known.length / words.length < 0.4) return [];
  const query = project(vector(known));
  const hits = rules
    .map((rule, index) => {
      const lexical = known.reduce(
        (sum, word) => sum + vectors[index]![vocabulary.indexOf(word)]!,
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

export function answer(question: string, hybrid = true) {
  const results = retrieve(question, hybrid);
  const sources = results.slice(
    0,
    /\band\b|r\d+.*r\d+/i.test(question) ? 2 : 1,
  );
  return {
    sources,
    text:
      sources.map((rule) => rule.text).join(" ") ||
      "I couldn't find support for that in the robotics guide.",
  };
}
export { rules };
