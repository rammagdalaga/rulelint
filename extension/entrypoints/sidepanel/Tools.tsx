import { useEffect, useState, useRef } from "react";
import { checkPage, readVisibleText, relatedRules } from "../../src/page";
import { verifyAnswer } from "../../src/generate";
import type { Guide } from "../../src/import";

export function PageCheck({ rules }: { rules: Guide["rules"] }) {
  const [message, setMessage] = useState("Checking the current page…");
  const [findings, setFindings] = useState<string[]>([]);
  const [related, setRelated] = useState<Guide["rules"]>([]);
  const scannedTab = useRef<number | null>(null);
  const revision = useRef(0);
  async function scan() {
    const current = ++revision.current;
    setFindings([]);
    setRelated([]);
    setMessage("Checking the current page…");
    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (!tab?.id || !tab.url?.match(/^https?:/)) throw Error();
      if (current !== revision.current) return;
      scannedTab.current = tab.id;
      const [frame] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: readVisibleText,
      });
      if (current !== revision.current) return;
      if (!frame?.result) {
        setMessage("No readable page text found.");
        return;
      }
      const matches = checkPage(frame.result, rules);
      setRelated(relatedRules(frame.result, rules));
      setFindings(matches);
      setMessage(
        new URL(tab.url).hostname +
          " · " +
          (matches.length
            ? matches.length + " possible matches"
            : "No quoted restrictions matched"),
      );
    } catch {
      if (current === revision.current)
        setMessage(
          "Open RuleLint from the toolbar on a regular web page to check it.",
        );
    }
  }
  useEffect(() => {
    function clear() {
      revision.current++;
      setFindings([]);
      setRelated([]);
      setMessage("Page changed. Open RuleLint again or recheck this tab.");
    }
    function visibility() {
      if (document.hidden) clear();
    }
    if (!document.hidden) void scan();
    document.addEventListener("visibilitychange", visibility);
    chrome.tabs.onActivated.addListener(clear);
    const onUpdate = (id: number, info: chrome.tabs.OnUpdatedInfo) => {
      if (id === scannedTab.current && info.status === "loading") clear();
    };
    chrome.tabs.onUpdated.addListener(onUpdate);
    return () => {
      revision.current++;
      document.removeEventListener("visibilitychange", visibility);
      chrome.tabs.onActivated.removeListener(clear);
      chrome.tabs.onUpdated.removeListener(onUpdate);
    };
  }, [rules]);
  return (
    <section className="check">
      <div className="row">
        <b>Page check</b>
        <button onClick={scan}>Recheck</button>
      </div>
      <small role="status">{message}</small>
      {findings.map((item) => (
        <p key={item}>{item}</p>
      ))}
      {!!related.length && (
        <details>
          <summary>Related passages ({related.length})</summary>
          {related.map((rule) => (
            <p key={rule.id}>
              {rule.id} · {rule.text}
            </p>
          ))}
        </details>
      )}
      <details>
        <summary>What gets checked?</summary>One local snapshot of visible page
        text, up to 40,000 characters. Use a rule like <em>Do not use "TBD"</em>
        . Matches need review. Form fields and editable areas are skipped.
      </details>
    </section>
  );
}

export function ProviderAnswer({
  question,
  sources,
}: {
  question: string;
  sources: Guide["rules"];
}) {
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function send() {
    setBusy(true);
    setMessage("Waiting for your provider…");
    const request = new AbortController();
    controller.current = request;
    try {
      const evidence = sources.map(({ id, text }) => ({ id, text }));
      const response = await fetch("http://127.0.0.1:8000/answer", {
        method: "POST",
        redirect: "error",
        credentials: "omit",
        cache: "no-store",
        referrerPolicy: "no-referrer",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + code.trim(),
        },
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(22000)]),
        body: JSON.stringify({ question, evidence }),
      });
      if (!response.ok) {
        setMessage(
          response.status === 401
            ? "Check your session code."
            : "The gateway could not complete this request.",
        );
        return;
      }
      setMessage(verifyAnswer((await response.json()).answer, evidence));
    } catch {
      setMessage(
        "No verified response. Check the local gateway and the quoted evidence.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="provider">
      <summary>Ask my AI</summary>
      <p>Start the local gateway in the project folder.</p>
      <code>uv run --directory backend python -m app.gateway</code>
      <p>
        Enter the temporary code from your terminal. Keep your provider key in
        the terminal.
      </p>
      <input
        type="password"
        placeholder="Session code"
        aria-label="Session code"
        autoComplete="off"
        value={code}
        onChange={(e) => setCode(e.target.value)}
      />
      <p>
        Your provider will receive the question and the{" "}
        {sources.length === 1 ? "passage" : "passages"} shown above. Only send
        material you can share.
      </p>
      <button disabled={busy || !code.trim()} onClick={send}>
        Send to my provider
      </button>
      <p role="status">{message}</p>
    </details>
  );
}
