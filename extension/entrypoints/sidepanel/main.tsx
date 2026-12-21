import { useEffect, useMemo, useState } from "react";
import { Answer } from "./Answer";
import { createRoot } from "react-dom/client";
import { PageCheck, ProviderAnswer } from "./Tools";
import { importGuide, type Guide } from "../../src/import";
import { indexGuide, rules as sample } from "../../src/retrieve";
import "./style.css";

const suggestions = [
  "Which verbs are allowed?",
  "What if the hand is hidden?",
  "When should I split subgoals?",
];
function Panel() {
  const [guide, setGuide] = useState<Guide | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const rules = guide?.rules ?? sample;
  const { answer } = useMemo(() => indexGuide(rules), [rules]);
  useEffect(() => {
    chrome.storage.local
      .get("guide")
      .then((data) => setGuide((data.guide as Guide) ?? null))
      .catch(() => setError("Could not read local storage."))
      .finally(() => setReady(true));
  }, []);
  async function replace(files: FileList | null) {
    setBusy(true);
    setError("");
    try {
      const next = files ? await importGuide(files) : null;
      if (next) await chrome.storage.local.set({ guide: next });
      else await chrome.storage.local.remove("guide");
      setGuide(next);
      setQuery("");
      ask("");
      setBrowse(false);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Import failed. Check your document.",
      );
    } finally {
      setBusy(false);
    }
  }

  const [query, setQuery] = useState("");
  const [question, ask] = useState("");
  const [browse, setBrowse] = useState(false);
  const result = useMemo(
    () => (question ? answer(question) : null),
    [question],
  );
  if (!ready) return <main>Loading guide…</main>;
  return (
    <>
      <header>
        <strong>
          <span aria-hidden="true">✓</span> RuleLint
        </strong>
        <button onClick={() => setBrowse(!browse)}>
          {browse ? "Back to search" : "View guide"}
        </button>
      </header>
      <main>
        <section className="guide">
          <div className="row">
            <b>{guide?.name ?? "Robotics sample"}</b>
            <label className="upload">
              {busy ? "Reading…" : "Upload guide"}
              <input
                aria-label="Upload guide"
                type="file"
                disabled={busy}
                multiple
                accept=".md,.txt,.pdf,.docx,.json"
                onChange={async (e) => {
                  const input = e.currentTarget;
                  if (input.files?.length) await replace(input.files);
                  input.value = "";
                }}
              />
            </label>
          </div>
          <small>PDF, DOCX, TXT, MD or JSON · Up to five files</small>
          {guide && (
            <div>
              <small>New uploads replace this local guide. </small>
              <button disabled={busy} onClick={() => replace(null)}>
                Remove guide
              </button>
            </div>
          )}
          {error && <p role="alert">{error}</p>}
        </section>
        {browse ? (
          <>
            <h1>Guide clauses</h1>
            {rules.map((rule) => (
              <article key={rule.id}>
                <b>
                  {rule.id} / {rule.title}
                </b>
                <p>{rule.text}</p>
              </article>
            ))}
          </>
        ) : (
          <>
            <h1>Ask the guide</h1>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                ask(query.trim());
              }}
            >
              <textarea
                aria-label="Question"
                rows={3}
                placeholder="What would you like to check?"
                maxLength={500}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();
                    ask(query.trim());
                  }
                }}
              />
              <div>
                <small>On this device</small>
                <button disabled={!query.trim()}>Ask ↵</button>
              </div>
            </form>
            <PageCheck rules={rules} />
            <section aria-live="polite">
              {result ? (
                <>
                  <h2>{question}</h2>
                  {result.sources.length > 0 && (
                    <Answer
                      key={question}
                      question={question}
                      sources={result.sources}
                    />
                  )}
                  {result.sources.length ? (
                    result.sources.map((rule) => (
                      <article key={rule.id}>
                        <b>
                          {rule.id} / {rule.title}
                        </b>
                        <p>{rule.text}</p>
                      </article>
                    ))
                  ) : (
                    <p>{result.text}</p>
                  )}
                  {!!result.sources.length && (
                    <ProviderAnswer
                      key={question}
                      question={question}
                      sources={result.sources}
                    />
                  )}
                  <button
                    onClick={() => {
                      ask("");
                      setQuery("");
                    }}
                  >
                    Clear search
                  </button>
                </>
              ) : (
                <>
                  <h2>Try a question</h2>
                  {(guide
                    ? rules
                        .slice(0, 3)
                        .map((rule) => rule.id + " " + rule.text.slice(0, 60))
                    : suggestions
                  ).map((item) => (
                    <button
                      className="suggestion"
                      key={item}
                      onClick={() => {
                        setQuery(item);
                        ask(item);
                      }}
                    >
                      {item}
                      <span aria-hidden="true">↗</span>
                    </button>
                  ))}
                </>
              )}
            </section>
          </>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Panel />);
