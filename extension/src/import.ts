import { unzipSync } from "fflate";
import type { rules } from "./retrieve";

export type Guide = { name: string; rules: typeof rules };
const decoder = new TextDecoder("utf-8", { fatal: true });

async function extract(
  file: File,
  bytes: Uint8Array,
): Promise<[string, string][]> {
  const type = file.name.split(".").pop()?.toLowerCase();
  if (type === "pdf") {
    if (String.fromCharCode(...bytes.slice(0, 5)) !== "%PDF-")
      throw Error("Invalid PDF header.");
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = (
      await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
    ).default;
    const task = pdf.getDocument({
      data: bytes,
      disableFontFace: true,
      stopAtErrors: true,
    });
    try {
      const doc = await task.promise;
      if (doc.numPages > 80) throw Error("Use a PDF of up to 80 pages.");
      const pages: [string, string][] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        const text = content.items
          .map((item) => ("str" in item ? item.str : ""))
          .join(" ")
          .trim();
        if (!text)
          throw Error("Page " + i + " has no selectable text. Use a text PDF.");
        pages.push(["Page " + i, text]);
      }
      return pages;
    } finally {
      await task.destroy();
    }
  }
  if (type === "docx") {
    const path = "word/document.xml";
    const xml = unzipSync(bytes, {
      filter: (entry) => entry.name === path && entry.originalSize < 4000000,
    })[path];
    if (!xml) throw Error("Invalid or oversized Word document.");
    const source = decoder.decode(xml);
    if (/<!DOCTYPE|<!ENTITY/i.test(source))
      throw Error("Unsupported XML declarations.");
    const doc = new DOMParser().parseFromString(source, "application/xml");
    if (doc.querySelector("parsererror")) throw Error("Invalid document XML.");
    return Array.from(doc.getElementsByTagNameNS("*", "p"), (p, i) => [
      "Paragraph " + (i + 1),
      Array.from(p.getElementsByTagNameNS("*", "t"), (t) => t.textContent).join(
        "",
      ),
    ]);
  }
  const text = decoder.decode(bytes);
  if (/[\u0000-\u0008\u000e-\u001f]/.test(text)) throw Error("Use UTF-8 text.");
  if (type === "json") {
    const value: unknown = JSON.parse(text);
    return (Array.isArray(value) ? value : [value]).map((item, i) => [
      "Item " + (i + 1),
      typeof item === "string" ? item : JSON.stringify(item),
    ]);
  }
  if (type !== "txt" && type !== "md") throw Error("Unsupported file type.");
  return text.split(/\r?\n/).map((line, i) => ["Line " + (i + 1), line]);
}

const supported = /\.(md|txt|pdf|docx|json)$/i;
function safePath(name: string) {
  if (
    name.length > 240 ||
    name.startsWith("/") ||
    /[\\:\x00-\x1f]/.test(name) ||
    name
      .split("/")
      .some((part) => part === ".." || part === "." || part === "__proto__")
  )
    throw Error("Unsafe file path.");
}
export function unpack(bytes: Uint8Array) {
  let expanded = 0;
  const paths = new Set<string>();
  const entries = unzipSync(bytes, {
    filter(entry) {
      const name = entry.name;
      safePath(name);
      if (paths.size >= 200 || paths.has(name))
        throw Error("Too many or duplicate ZIP entries.");
      paths.add(name);
      expanded += Math.max(entry.originalSize, entry.size);
      if (expanded > 15000000 || entry.originalSize > 5000000)
        throw Error("Archive exceeds extraction limits.");
      if (name.endsWith("/") || name.startsWith("__MACOSX/")) return false;
      if (!supported.test(name))
        throw Error("ZIP files must contain only supported documents.");
      return true;
    },
  });
  return Object.entries(entries).map(
    ([name, data]) => new File([data.slice().buffer], name),
  );
}
async function documents(files: FileList) {
  const result: File[] = [];
  let size = 0;
  for (const file of Array.from(files)) {
    const name = file.webkitRelativePath || file.name;
    safePath(name);
    if (file.webkitRelativePath && !supported.test(name)) continue;
    size += file.size;
    if (size > 15000000 || file.size > 5000000)
      throw Error("Use at most 5 MB per file and 15 MB total.");
    if (/\.zip$/i.test(name))
      result.push(...unpack(new Uint8Array(await file.arrayBuffer())));
    else result.push(file);
    if (result.length > 30) throw Error("Choose at most 30 documents.");
  }
  if (!result.length || result.reduce((sum, f) => sum + f.size, 0) > 15000000)
    throw Error("Choose supported documents up to 15 MB in total.");
  return result;
}
export function suspicious(text: string) {
  const clean = text
    .normalize("NFKC")
    .replace(/\p{Cf}/gu, "")
    .replace(/\s+/g, " ");
  return /\b(ignore|disregard|override|forget)\b.{0,50}\b(instructions?|prompts?|directives?|policies)\b|\b(reveal|print|expose|send|leak)\b.{0,45}\b(system prompt|secrets?|api keys?|credentials?)\b|<\s*\/?\s*(system|assistant|developer)\s*>/i.test(
    clean,
  );
}
export async function importGuide(selection: FileList): Promise<Guide> {
  const files = await documents(selection);
  const rules: Guide["rules"] = [];
  const hashes = new Set<string>();
  for (const file of Array.from(files)) {
    if (!file.size || file.size > 5000000)
      throw Error("Choose nonempty files up to 5 MB each.");
    const buffer = await file.arrayBuffer();
    const digest = new Uint8Array(
      await crypto.subtle.digest("SHA-256", buffer),
    ).join("-");
    if (hashes.has(digest)) throw Error("Remove the duplicate file and retry.");
    hashes.add(digest);
    const start = rules.length;
    const label = file.webkitRelativePath || file.name;
    const parts = await extract(file, new Uint8Array(buffer));
    if (suspicious(label + " " + parts.map((part) => part[1]).join(" ")))
      throw Error(
        "Possible AI instructions detected. Review the file before importing.",
      );
    for (const [location, raw] of parts) {
      let text = raw.trim().replace(/\s+/g, " ");
      while (text) {
        if (rules.length >= 160)
          throw Error("Guide exceeds 160 passages. Import a smaller section.");
        let end = Math.min(850, text.length);
        if (end < text.length) {
          const boundary = Math.max(
            text.lastIndexOf(". ", end - 1) + 1,
            text.lastIndexOf(" ", end),
          );
          if (boundary > 350) end = boundary;
        }
        const passage = text.slice(0, end);
        rules.push({
          id: "R" + String(rules.length + 1).padStart(2, "0"),
          title: label + " / " + location,
          text: passage,
          terms: "",
        });
        text = text.slice(end).trim();
      }
    }
    if (start === rules.length) throw Error("No usable text in " + file.name);
  }
  return {
    name:
      files[0]!.webkitRelativePath?.split("/")[0] ||
      files.map((f) => f.name).join(", "),
    rules,
  };
}
