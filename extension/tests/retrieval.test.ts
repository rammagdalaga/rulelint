import { expect, test } from "vitest";
import { answer, retrieve } from "../src/retrieve";
import dev from "../../evals/datasets/dev.json";
import heldout from "../../evals/datasets/heldout.json";

for (const [split, cases] of Object.entries({ dev, heldout })) {
  for (const hybrid of [false, true]) {
    test(split + (hybrid ? " hybrid" : " BM25"), () => {
      let correct = 0,
        found = 0,
        total = 0;
      for (const item of cases) {
        const result = answer(item.query, hybrid);
        const ids = result.sources.map((source) => source.id);
        const top = retrieve(item.query, hybrid);
        total += item.citations.length;
        found += item.citations.filter((id) =>
          top.some((rule) => rule.id === id),
        ).length;
        if (
          ids.length === item.citations.length &&
          item.citations.every((id) => ids.includes(id)) &&
          result.text.includes(item.contains)
        )
          correct++;
      }
      console.log({
        split,
        hybrid,
        correct,
        cases: cases.length,
        found,
        total,
      });
      expect(total).toBeGreaterThan(0);
      expect(correct).toBe(cases.length);
    });
  }
}
test("unknown references abstain", () =>
  expect(answer("R99").sources).toEqual([]));
