import { useEffect, useState } from "react";
import { generate, localModel } from "../../src/generate";
import type { rules } from "../../src/retrieve";

export function Answer({
  question,
  sources,
}: {
  question: string;
  sources: typeof rules;
}) {
  const [message, setMessage] = useState("Checking for a local model…");
  useEffect(() => {
    const controller = new AbortController();
    async function run() {
      try {
        if (!localModel || (await localModel.availability()) !== "available") {
          setMessage("Local model unavailable. Showing matching clauses.");
          return;
        }
        if (controller.signal.aborted) return;
        setMessage("Reading the matching clauses…");
        const text = await generate(
          localModel,
          question,
          sources,
          AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]),
        );
        if (!controller.signal.aborted) setMessage(text);
      } catch {
        if (!controller.signal.aborted)
          setMessage("No verified model answer. Showing matching clauses.");
      }
    }
    void run();
    return () => controller.abort();
  }, [question, sources]);
  return <p>{message}</p>;
}
