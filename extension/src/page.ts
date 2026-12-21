import type { rules } from "./retrieve";

export function readVisibleText() {
  if (!["https:", "http:"].includes(location.protocol)) return "";
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let text = "";
  let remaining = 15000;
  while (walker.nextNode() && remaining-- > 0 && text.length < 40000) {
    const node = walker.currentNode;
    const parent = node.parentElement;
    if (
      !parent ||
      parent.isContentEditable ||
      parent.closest(
        "input,textarea,select,form,script,style,noscript,[hidden],[aria-hidden=true],[role=textbox],[contenteditable]",
      )
    )
      continue;
    if (
      !parent.checkVisibility({
        visibilityProperty: true,
        opacityProperty: true,
      })
    )
      continue;
    text += " " + node.textContent?.slice(0, 39999 - text.length);
  }
  return text.trim();
}

export function checkPage(text: string, guide: typeof rules) {
  const findings: string[] = [];
  const normalized = text.toLowerCase().replace(/\s+/g, " ");
  for (const rule of guide) {
    const pattern =
      /(?:avoid|never use|do not use|forbid(?:den)?|must not use|prohibited)\s*(?:the (?:word|term|phrase)\s*)?[:\s]*["“‘']([^"”’']{1,80})["”’']/gi;
    for (const match of rule.text.matchAll(pattern)) {
      const term = match[1]!.trim();
      if (term && normalized.includes(term.toLowerCase()))
        findings.push(rule.id + " · Found “" + term + "”");
    }
  }
  return [...new Set(findings)];
}

// Surface relevant passages separately from explicit restriction matches.
export function relatedRules(text: string, guide: typeof rules) {
  function terms(value: string) {
    return new Set(
      value
        .toLowerCase()
        .match(/[\p{L}\p{N}]{4,}/gu)
        ?.filter(
          (word) =>
            ![
              "they",
              "when",
              "with",
              "from",
              "this",
              "that",
              "your",
              "have",
              "will",
              "must",
              "should",
              "there",
              "then",
              "only",
            ].includes(word),
        ),
    );
  }
  const words = terms(text);
  return guide
    .map((rule) => {
      const overlap = Array.from(terms(rule.text)).filter((word) =>
        words.has(word),
      );
      return { rule, count: overlap.length };
    })
    .filter((hit) => hit.count >= 3)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
    .map((hit) => hit.rule);
}
