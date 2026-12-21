import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  FileUp,
  KeyRound,
  MessageCircle,
  Plus,
  ScanText,
  SquarePen,
  X,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "../../src/components/ui/dropdown-menu";
import { Answer } from "./Answer";
import { PageCheck, ProviderAnswer } from "./Tools";
import { importGuide, type Guide } from "../../src/import";
import { indexGuide, rules as sample } from "../../src/retrieve";
import "../../src/globals.css";
import "./style.css";

const sections = {
  Questions: MessageCircle,
  "API settings": KeyRound,
  "Upload documents": FileUp,
  "View guides": BookOpen,
  "Page check": ScanText,
};
type Section = keyof typeof sections;
const examples = [
  "Which verbs are allowed?",
  "What if the hand is hidden?",
  "When should I split subgoals?",
];
function Panel() {
  const [view, open] = useState<Section>("Questions");
  const [library, setLibrary] = useState<Guide[]>([]);
  const guide = library[0];
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const scroll = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const rules = guide?.rules ?? sample;
  const name = guide?.name ?? "Robotics sample";
  const { answer } = useMemo(() => indexGuide(rules), [rules]);
  const results = useMemo(
    () => history.map((q) => answer(q)),
    [history, answer],
  );
  const chat = view === "Questions";
  useEffect(() => {
    chrome.storage.local
      .get(["library", "guide"])
      .then((data) =>
        setLibrary(
          (data.library as Guide[]) ??
            (data.guide ? [data.guide as Guide] : []),
        ),
      )
      .catch(() => setError("Could not load the local guide."))
      .finally(() => setReady(true));
  }, []);
  useEffect(() => {
    if (chat) {
      scroll.current
        ?.querySelector(".turn:last-child")
        ?.scrollIntoView({ block: "start" });
      input.current?.focus();
    } else scroll.current?.scrollTo(0, 0);
  }, [history, view]);
  function reset() {
    setHistory([]);
    setQuery("");
    open("Questions");
    input.current?.focus();
  }
  function ask(text: string) {
    if (!text.trim()) return;
    setHistory((h) => [...h, text.trim()]);
    setQuery("");
  }
  async function replace(files: FileList | null, selected?: Guide) {
    setBusy(true);
    setError("");
    try {
      const next = files ? await importGuide(files) : selected;
      if (files && library.length >= 10)
        throw Error("Remove a saved guide before adding another.");
      const updated = next
        ? [next, ...library.filter((entry) => entry !== next)]
        : library.slice(1);
      await chrome.storage.local.set({ library: updated });
      await chrome.storage.local.remove("guide");
      setLibrary(updated);
      setFilter("");
      reset();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not import the guide.");
    } finally {
      setBusy(false);
    }
  }
  if (!ready) return <main>Loading…</main>;
  const matches = rules.filter((r) =>
    [r.id, r.title, r.text]
      .join(" ")
      .toLowerCase()
      .includes(filter.toLowerCase()),
  );
  return (
    <>
      <header>
        <DropdownMenu>
          <DropdownMenuTrigger className="brand">
            RuleLint <ChevronDown size={15} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-52 p-1.5">
            {(Object.keys(sections) as Section[]).map((item) => {
              const Icon = sections[item];
              return (
                <DropdownMenuItem key={item} onSelect={() => open(item)}>
                  <Icon />
                  {item}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
        <div className="actions">
          <button
            aria-label="Check page"
            title="Page check"
            onClick={() => open("Page check")}
          >
            <ScanText />
          </button>
          <button aria-label="New chat" title="New chat" onClick={reset}>
            <SquarePen />
          </button>
          {!chat && (
            <button
              aria-label="Back to questions"
              onClick={() => open("Questions")}
            >
              <X />
            </button>
          )}
        </div>
      </header>
      <main ref={scroll}>
        {!chat && <h1>{view}</h1>}
        {error && <p role="alert">{error}</p>}
        <div hidden={view !== "Page check"}>
          <PageCheck rules={rules} />
        </div>
        {view === "API settings" && (
          <section>
            <h2>Connect your provider</h2>
            <p>
              Run this in the RuleLint project folder. Enter your HTTPS chat
              completions URL, model and API key in the terminal.
            </p>
            <code>uv run --directory backend python -m app.gateway</code>
            <label>
              Session code
              <input
                aria-label="Session code"
                type="password"
                autoComplete="off"
                placeholder="Paste the temporary code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </label>
            <p>
              Kept in this panel until you clear it or close the panel. Choose
              Ask my AI under an answer to review what you send.
            </p>
            <button className="primary" onClick={() => open("Questions")}>
              Return to questions
            </button>
            {code && <button onClick={() => setCode("")}>Clear code</button>}
          </section>
        )}
        {view === "Upload documents" && (
          <section>
            {["Files or ZIP", "Folder"].map((choice, index) => (
              <label key={choice} className="drop">
                <FileUp size={20} />
                {busy ? "Reading…" : choice}
                <input
                  aria-label={index ? "Upload folder" : "Upload guide"}
                  type="file"
                  disabled={busy}
                  multiple
                  {...(index
                    ? { webkitdirectory: "" }
                    : { accept: ".md,.txt,.pdf,.docx,.json,.zip" })}
                  onChange={async (e) => {
                    const field = e.currentTarget;
                    if (field.files?.length) await replace(field.files);
                    field.value = "";
                  }}
                />
              </label>
            ))}
            <p>
              PDF, DOCX, TXT, Markdown or JSON. Up to 30 documents, 5 MB each
              and 15 MB total.
            </p>
            <p>
              Each import creates a local guide. Switch between saved guides in
              View guides. Switching clears the chat.
            </p>
            <h2>Current guide</h2>
            <p>{name}</p>
            {guide && (
              <button onClick={() => replace(null)} disabled={busy}>
                Remove guide
              </button>
            )}
          </section>
        )}
        {view === "View guides" && (
          <section>
            {library.length > 1 && (
              <label>
                Saved guides
                <select
                  value="0"
                  disabled={busy}
                  onChange={(e) =>
                    replace(null, library[Number(e.target.value)])
                  }
                >
                  {library.map((g, i) => (
                    <option key={i} value={i}>
                      {i + 1}. {g.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <h2>{name}</h2>
            {guide && (
              <button disabled={busy} onClick={() => replace(null)}>
                Remove guide
              </button>
            )}
            <input
              type="search"
              aria-label="Find a passage"
              placeholder="Find a passage…"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
            {!matches.length && <p>No matching passages.</p>}
            {matches.map((r) => (
              <article key={r.id}>
                <b>
                  {r.id} / {r.title}
                </b>
                <p>{r.text}</p>
              </article>
            ))}
          </section>
        )}
        {chat && !history.length && (
          <section className="welcome">
            <h1>Ask your guide</h1>
            {(guide
              ? rules.slice(0, 3).map((r) => r.id + " " + r.text.slice(0, 60))
              : examples
            ).map((item) => (
              <button key={item} className="idea" onClick={() => ask(item)}>
                <MessageCircle />
                <span>{item}</span>
                <ArrowUpRight />
              </button>
            ))}
          </section>
        )}
        <div hidden={!chat} className="thread">
          {history.map((q, i) => {
            const result = results[i]!;
            return (
              <section className="turn" key={i}>
                <p className="question">{q}</p>
                {result.sources.length ? (
                  <>
                    <Answer question={q} sources={result.sources} />
                    {result.sources.map((r) => (
                      <article key={r.id}>
                        <b>
                          {r.id} / {r.title}
                        </b>
                        <p>{r.text}</p>
                      </article>
                    ))}
                    <ProviderAnswer
                      code={code}
                      connect={() => open("API settings")}
                      question={q}
                      sources={result.sources}
                    />
                  </>
                ) : (
                  <p>{result.text}</p>
                )}
              </section>
            );
          })}
        </div>
      </main>
      {chat && (
        <footer>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(query);
            }}
          >
            <textarea
              ref={input}
              aria-label="Question"
              rows={2}
              placeholder="Ask RuleLint…"
              maxLength={500}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  ask(query);
                }
              }}
            />
            <div className="row">
              <button
                type="button"
                title="Upload documents"
                aria-label="Upload documents"
                onClick={() => open("Upload documents")}
              >
                <Plus />
              </button>
              <button
                type="button"
                className="source"
                onClick={() => open("View guides")}
              >
                <BookOpen />
                <span>{name}</span>
              </button>
              <button
                aria-label="Send question"
                className="send"
                disabled={!query.trim()}
              >
                <ArrowUp />
              </button>
            </div>
          </form>
        </footer>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Panel />);
