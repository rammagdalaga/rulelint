import { test, expect, vi } from "vitest";
import { generate } from "../src/generate";
import { answer } from "../src/retrieve";

test("only accepts sentences copied from the cited clause", async () => {
  const question = "R03";
  const { sources } = answer(question);
  const quote = "Name the object with a lowercase singular noun.";
  const destroy = vi.fn();
  const prompt = vi
    .fn()
    .mockResolvedValueOnce(JSON.stringify([{ id: "R03", quote }]))
    .mockResolvedValueOnce(
      JSON.stringify([{ id: "R03", quote: "Always use red." }]),
    );
  const model = {
    availability: async () => "available",
    create: async () => ({ prompt, destroy }),
  };
  const signal = new AbortController().signal;
  await expect(generate(model, question, sources, signal)).resolves.toBe(
    quote + " [R03]",
  );
  await expect(generate(model, question, sources, signal)).rejects.toThrow(
    "Invalid citation",
  );
  expect(destroy).toHaveBeenCalledTimes(2);
});
