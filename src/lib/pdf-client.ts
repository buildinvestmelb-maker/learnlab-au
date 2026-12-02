"use client";

import {
  parseLinkedInProfileText,
  validateLinkedInPdfBuffer,
  type ParsedLinkedInDraft,
} from "@/lib/linkedin-parser";

export type PdfExtractResult =
  | { ok: true; draft: ParsedLinkedInDraft }
  | { ok: false; error: string };

/**
 * Extracts text from a LinkedIn "Save to PDF" file strictly inside the browser using pdfjs-dist.
 * Raw PDF bytes never leave the device and are discarded immediately after structured extraction.
 */
export async function extractLinkedInPdfInBrowser(
  file: File,
  viaLinkedInOAuth: boolean
): Promise<PdfExtractResult> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  const validation = validateLinkedInPdfBuffer(file.name, bytes);
  if (!validation.valid) {
    return {
      ok: false,
      error: validation.error ?? "Please upload a valid LinkedIn Save-to-PDF export.",
    };
  }

  try {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

    const loadingTask = pdfjs.getDocument({ data: bytes });
    const pdf = await loadingTask.promise;
    const maxPages = Math.min(pdf.numPages, 12);

    const pageTexts: string[] = [];
    for (let pageNum = 1; pageNum <= maxPages; pageNum += 1) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();

      // Reconstruct readable lines by grouping text items along vertical y-bands
      const lines: Array<{ y: number; text: string }> = [];
      for (const item of content.items) {
        if (!("str" in item)) continue;
        const text = item.str.trim();
        if (!text) continue;
        const y = Math.round(item.transform[5] ?? 0);
        const existing = lines.find((line) => Math.abs(line.y - y) <= 3);
        if (existing) {
          existing.text = `${existing.text} ${text}`;
        } else {
          lines.push({ y, text });
        }
      }
      lines.sort((a, b) => b.y - a.y);
      pageTexts.push(lines.map((l) => l.text).join("\n"));
    }

    const fullText = pageTexts.join("\n").trim();
    if (fullText.length < 12) {
      return {
        ok: false,
        error:
          "We could not read selectable text from that PDF. Export directly from LinkedIn (Resources → Save to PDF) rather than uploading a scanned screenshot.",
      };
    }

    const draft = parseLinkedInProfileText(
      fullText,
      viaLinkedInOAuth ? "linkedin_oauth_pdf" : "linkedin_pdf"
    );

    return { ok: true, draft };
  } catch {
    return {
      ok: false,
      error:
        "That PDF appears corrupted or password-protected and could not be read. Export a fresh copy from LinkedIn (Resources → Save to PDF) or use the paste option below.",
    };
  }
}
