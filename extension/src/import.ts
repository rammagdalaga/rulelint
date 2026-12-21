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

export async function importGuide(files: FileList): Promise<Guide> {
  if (!files.length || files.length > 5)
    throw Error("Select one to five files.");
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
    for (const [location, raw] of await extract(file, new Uint8Array(buffer))) {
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
          title: file.name + " / " + location,
          text: passage,
          terms: "",
        });
        text = text.slice(end).trim();
      }
    }
    if (start === rules.length) throw Error("No usable text in " + file.name);
  }
  return { name: Array.from(files, (f) => f.name).join(", "), rules };
}
