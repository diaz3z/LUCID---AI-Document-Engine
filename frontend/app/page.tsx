import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden px-6 py-6">
      <div className="pointer-events-none absolute left-1/2 top-24 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-accent/10 blur-[130px]" />

      <nav className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between">
        <div className="text-sm font-semibold tracking-tight text-white">
          LUCID <span className="font-serif italic font-normal text-accent">Engine</span>
        </div>
        <Link
          href="/upload"
          className="rounded-md border border-border px-4 py-2 text-sm text-white transition hover:border-accent/60 hover:bg-white/5"
        >
          Try OCR
        </Link>
      </nav>

      <section className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center pb-20 pt-20">
        <p className="mb-5 text-xs font-medium uppercase tracking-[0.22em] text-foreground">
          AI Document Engine
        </p>
        <h1 className="max-w-5xl text-[64px] font-semibold leading-[0.94] tracking-normal text-white md:text-[92px]">
          Precise <span className="font-serif italic font-normal text-accent">OCR</span> for messy documents
        </h1>
        <p className="mt-8 max-w-2xl text-base leading-7 text-foreground">
          Upload images or PDFs, choose the OCR engine, and review clean text with grounded word-level bounding boxes.
        </p>
        <Link
          href="/upload"
          className="mt-10 inline-flex w-fit items-center gap-2 rounded-md bg-white px-5 py-3 text-sm font-medium text-black transition hover:scale-[1.02]"
        >
          Try OCR
          <ArrowRight size={16} />
        </Link>

        <div className="mt-16 grid max-w-4xl grid-cols-1 gap-4 border-t border-border pt-6 text-sm text-foreground md:grid-cols-3">
          <span>TesseractOCR, EasyOCR, DocTR</span>
          <span>PDF, PNG, JPG, JPEG up to 10MB</span>
          <span>Text and JSON export, no LLMs</span>
        </div>
      </section>
    </main>
  );
}
