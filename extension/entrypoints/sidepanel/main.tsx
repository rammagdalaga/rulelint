import { useMemo, useState } from "react";
import { Answer } from "./Answer";
import { createRoot } from "react-dom/client";
import { answer, rules } from "../../src/retrieve";
import "./style.css";

const suggestions = [
  "Which verbs are allowed?",
  "What if the hand is hidden?",
  "When should I split subgoals?",
];
function Panel() {
  const [query, setQuery] = useState("");
  const [question, ask] = useState("");
  const [browse, setBrowse] = useState(false);
  const result = useMemo(
    () => (question ? answer(question) : null),
    [question],
  );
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
        <p className="source">Robotics annotation · Synthetic guide</p>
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
                placeholder="Ask about an action, object or frame…"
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
                  {suggestions.map((item) => (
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
