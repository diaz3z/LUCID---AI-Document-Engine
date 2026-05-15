"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Braces, Download, FileText, ScanLine, Search, ZoomIn, ZoomOut } from "lucide-react";

interface OcrWord {
  text: string;
  bbox: [number, number, number, number];
  confidence: number;
}

interface OcrResult {
  file_name?: string;
  text: string;
  words: OcrWord[];
  model_used: string;
  processing_time: number;
  preview_url: string;
  preprocessing?: unknown;
}

type ExportContent = "text" | "json";
type ExportFormat = "txt" | "pdf";

export default function ResultPage() {
  const [result, setResult] = useState<OcrResult | null>(null);
  const [activeWord, setActiveWord] = useState<number | null>(null);
  const [view, setView] = useState<ExportContent>("text");
  const [exportContent, setExportContent] = useState<ExportContent>("text");
  const [exportFormat, setExportFormat] = useState<ExportFormat>("txt");
  const [zoom, setZoom] = useState(1);
  const [scale, setScale] = useState({ x: 1, y: 1 });
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const stored = sessionStorage.getItem("lucid:last-result");
    if (stored) {
      setResult(JSON.parse(stored) as OcrResult);
    }
  }, []);

  const backendUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
  const imageUrl = result?.preview_url?.startsWith("http") ? result.preview_url : `${backendUrl}${result?.preview_url ?? ""}`;
  const jsonOutput = result ? JSON.stringify(result, null, 2) : "";

  const updateScale = () => {
    const img = imageRef.current;
    if (!img) return;
    setScale({
      x: img.width / img.naturalWidth,
      y: img.height / img.naturalHeight,
    });
  };

  useEffect(() => {
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  const handleDownload = () => {
    if (!result) return;
    const content = exportContent === "text" ? result.text || "" : jsonOutput;
    const label = exportContent === "text" ? "extracted-text" : "ocr-output";
    const baseName = safeBaseName(result.file_name || "lucid-result");
    const filename = `${baseName}-${label}.${exportFormat}`;

    if (exportFormat === "pdf") {
      downloadBlob(createPdfBlob(content, exportContent === "text" ? "Extracted Text" : "JSON Output"), filename);
    } else {
      downloadBlob(new Blob([content], { type: "text/plain;charset=utf-8" }), filename);
    }
  };

  if (!result) {
    return (
      <main className="flex flex-1 items-center justify-center px-6">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-md border border-border bg-surface">
            <ScanLine className="text-white" size={24} />
          </div>
          <h1 className="text-3xl font-semibold text-white">No result yet</h1>
          <p className="mt-3 text-sm leading-6 text-foreground">
            Upload any image or document to extract text and inspect OCR regions.
          </p>
          <Link
            href="/upload"
            className="mt-7 inline-flex rounded-md bg-white px-5 py-3 text-sm font-medium text-black transition hover:scale-[1.02]"
          >
            Upload document
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-2">
      <section className="flex min-h-[52vh] flex-col border-b border-border bg-surface lg:h-[calc(100vh-56px)] lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-foreground">Preview</p>
            <h2 className="mt-1 truncate text-sm font-medium text-white">{result.file_name ?? "Processed document"}</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="rounded-md border border-border p-2 text-foreground transition hover:text-white"
              onClick={() => setZoom((value) => Math.max(0.75, value - 0.15))}
              aria-label="Zoom out"
            >
              <ZoomOut size={16} />
            </button>
            <button
              className="rounded-md border border-border p-2 text-foreground transition hover:text-white"
              onClick={() => setZoom((value) => Math.min(1.8, value + 0.15))}
              aria-label="Zoom in"
            >
              <ZoomIn size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-5">
          <div className="mx-auto w-fit origin-top transition-transform" style={{ transform: `scale(${zoom})` }}>
            <div className="relative inline-block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={imageRef}
                src={imageUrl}
                alt="Processed document"
                onLoad={updateScale}
                className="max-h-[76vh] max-w-full border border-border bg-background object-contain"
              />

              {result.words.map((word, index) => {
                const [x1, y1, x2, y2] = word.bbox;
                const active = activeWord === index;
                return (
                  <button
                    key={`${word.text}-${index}`}
                    aria-label={word.text}
                    onClick={() => setActiveWord(index)}
                    className={`absolute rounded-sm border transition ${
                      active
                        ? "z-20 border-accent bg-accent/30 shadow-[0_0_24px_rgba(139,92,246,0.45)]"
                        : "border-accent/35 bg-accent/10 hover:border-accent"
                    }`}
                    style={{
                      left: x1 * scale.x,
                      top: y1 * scale.y,
                      width: Math.max((x2 - x1) * scale.x, 8),
                      height: Math.max((y2 - y1) * scale.y, 8),
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="h-full overflow-y-auto bg-background px-5 py-6 lg:h-[calc(100vh-56px)] lg:px-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-foreground">Result</p>
              <h1 className="mt-2 text-4xl font-semibold text-white">Extracted Text</h1>
            </div>
            <div className="rounded-md border border-border bg-surface px-3 py-2 font-mono text-xs text-foreground">
              {result.model_used} / {result.processing_time.toFixed(2)}s
            </div>
          </div>

          <div className="mt-8 rounded-md border border-border bg-surface p-4">
            <div className="mb-4 flex items-center gap-2 text-sm text-white">
              <Download size={16} />
              Download Output
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <SegmentedControl
                value={exportContent}
                options={[
                  { value: "text", label: "Extracted Text" },
                  { value: "json", label: "JSON Output" },
                ]}
                onChange={(value) => setExportContent(value as ExportContent)}
              />
              <SegmentedControl
                value={exportFormat}
                options={[
                  { value: "txt", label: ".txt" },
                  { value: "pdf", label: ".pdf" },
                ]}
                onChange={(value) => setExportFormat(value as ExportFormat)}
              />
              <button
                onClick={handleDownload}
                className="inline-flex h-11 items-center justify-center rounded-md bg-white px-5 text-sm font-medium text-black transition hover:scale-[1.02]"
              >
                Download
              </button>
            </div>
          </div>

          <div className="mt-8 rounded-md border border-border bg-surface">
            <div className="flex items-center justify-between border-b border-border p-3">
              <div className="flex items-center gap-2 text-sm text-white">
                {view === "text" ? <FileText size={16} /> : <Braces size={16} />}
                {view === "text" ? "Extracted Text" : "JSON Output"}
              </div>
              <div className="flex rounded-md border border-border bg-background p-1">
                <button className={`rounded px-3 py-1 text-xs ${view === "text" ? "bg-white text-black" : "text-foreground"}`} onClick={() => setView("text")}>
                  Text
                </button>
                <button className={`rounded px-3 py-1 text-xs ${view === "json" ? "bg-white text-black" : "text-foreground"}`} onClick={() => setView("json")}>
                  JSON
                </button>
              </div>
            </div>
            {view === "text" ? (
              <p className="max-h-96 overflow-auto whitespace-pre-wrap p-5 font-mono text-sm leading-7 text-foreground">{result.text || "No text extracted."}</p>
            ) : (
              <pre className="max-h-96 overflow-auto p-5 font-mono text-xs leading-6 text-foreground">{jsonOutput}</pre>
            )}
          </div>

          <div className="mt-8">
            <div className="mb-4 flex items-center gap-2 text-sm text-white">
              <Search size={16} />
              OCR Regions
            </div>
            <div className="grid gap-2">
              {result.words.map((word, index) => (
                <button
                  key={`${word.text}-card-${index}`}
                  onMouseEnter={() => setActiveWord(index)}
                  onMouseLeave={() => setActiveWord(null)}
                  onClick={() => setActiveWord(index)}
                  className={`grid grid-cols-[1fr_auto] items-center gap-3 rounded-md border p-3 text-left transition ${
                    activeWord === index ? "border-accent bg-accent/10" : "border-border bg-surface hover:border-accent/50"
                  }`}
                >
                  <span className="truncate text-sm text-white">{word.text}</span>
                  <span className="font-mono text-xs text-foreground">{Math.round(word.confidence * 100)}%</span>
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </section>
    </main>
  );
}

function SegmentedControl({
  value,
  options,
  onChange,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex rounded-md border border-border bg-background p-1">
      {options.map((option) => (
        <button
          key={option.value}
          className={`min-h-9 flex-1 rounded px-3 text-xs transition ${
            value === option.value ? "bg-white text-black" : "text-foreground hover:text-white"
          }`}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function safeBaseName(name: string) {
  return name.replace(/\.[^/.]+$/, "").replace(/[^a-z0-9_-]+/gi, "-").replace(/^-+|-+$/g, "") || "lucid-result";
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function createPdfBlob(content: string, title: string) {
  const pageWidth = 595;
  const pageHeight = 842;
  const margin = 48;
  const fontSize = 11;
  const lineHeight = 16;
  const maxChars = 92;
  const lines = [`LUCID - ${title}`, "", ...wrapPdfLines(content || "No content.", maxChars)];
  const linesPerPage = Math.floor((pageHeight - margin * 2) / lineHeight);
  const pages: string[] = [];

  for (let start = 0; start < lines.length; start += linesPerPage) {
    const pageLines = lines.slice(start, start + linesPerPage);
    const body = pageLines
      .map((line, index) => `BT /F1 ${fontSize} Tf ${margin} ${pageHeight - margin - index * lineHeight} Td (${escapePdfText(line)}) Tj ET`)
      .join("\n");
    pages.push(body);
  }

  return buildPdf(pages, pageWidth, pageHeight);
}

function wrapPdfLines(content: string, maxChars: number) {
  const output: string[] = [];
  for (const rawLine of content.replace(/\r\n/g, "\n").split("\n")) {
    let line = rawLine;
    if (!line) {
      output.push("");
      continue;
    }
    while (line.length > maxChars) {
      output.push(line.slice(0, maxChars));
      line = line.slice(maxChars);
    }
    output.push(line);
  }
  return output;
}

function escapePdfText(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function buildPdf(pageBodies: string[], pageWidth: number, pageHeight: number) {
  const objects: string[] = [];
  const addObject = (body: string) => {
    objects.push(body);
    return objects.length;
  };

  const fontId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const pageIds: number[] = [];

  for (const body of pageBodies) {
    const streamId = addObject(`<< /Length ${body.length} >>\nstream\n${body}\nendstream`);
    const pageId = addObject(
      `<< /Type /Page /Parent 0 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${streamId} 0 R >>`,
    );
    pageIds.push(pageId);
  }

  const pagesId = addObject(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`);
  const catalogId = addObject(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);

  const fixedObjects = objects.map((object) => object.replace("/Parent 0 0 R", `/Parent ${pagesId} 0 R`));
  let pdf = "%PDF-1.4\n";
  const offsets = [0];

  fixedObjects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${fixedObjects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${fixedObjects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: "application/pdf" });
}
