"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ChevronDown,
  File as FileIcon,
  Image as ImageIcon,
  RotateCcw,
  SlidersHorizontal,
  Upload as UploadIcon,
  X,
} from "lucide-react";
import { fetchApi } from "@/lib/api";

type OcrModel = "tesseract" | "easyocr" | "doctr";
type ThresholdMode = "none" | "binary" | "adaptive";

interface OcrResponse {
  text: string;
  words: { text: string; bbox: [number, number, number, number]; confidence: number }[];
  model_used: string;
  processing_time: number;
  preview_url: string;
}

interface PreprocessSettings {
  grayscale: boolean;
  denoise: boolean;
  thresholdMode: ThresholdMode;
  binaryThreshold: number;
  adaptiveBlockSize: number;
  adaptiveC: number;
  invert: boolean;
  targetMaxDim: number;
}

const defaultSettings: PreprocessSettings = {
  grayscale: true,
  denoise: true,
  thresholdMode: "adaptive",
  binaryThreshold: 150,
  adaptiveBlockSize: 31,
  adaptiveC: 2,
  invert: false,
  targetMaxDim: 1200,
};

const models: { value: OcrModel; label: string; hint: string }[] = [
  { value: "tesseract", label: "TesseractOCR", hint: "Fast baseline OCR" },
  { value: "easyocr", label: "EasyOCR", hint: "Noisy images" },
  { value: "doctr", label: "DocTR", hint: "Deep document OCR" },
];

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [model, setModel] = useState<OcrModel>("tesseract");
  const [settings, setSettings] = useState<PreprocessSettings>(defaultSettings);
  const [isDragging, setIsDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const router = useRouter();

  const selectFile = useCallback((nextFile: File) => {
    setFile(nextFile);
    setError(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(nextFile.type.startsWith("image/") ? URL.createObjectURL(nextFile) : null);
  }, [preview]);

  const handleDrag = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(event.type === "dragenter" || event.type === "dragover");
  }, []);

  const handleDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    if (event.dataTransfer.files?.[0]) {
      selectFile(event.dataTransfer.files[0]);
    }
  }, [selectFile]);

  useEffect(() => {
    if (!preview || !canvasRef.current) return;

    const image = new window.Image();
    image.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const maxPreviewDim = 1000;
      const scale = Math.min(1, maxPreviewDim / Math.max(image.naturalWidth, image.naturalHeight));
      const width = Math.max(1, Math.round(image.naturalWidth * scale));
      const height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas.width = width;
      canvas.height = height;

      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return;

      context.drawImage(image, 0, 0, width, height);
      const imageData = context.getImageData(0, 0, width, height);
      const data = imageData.data;
      const gray = new Uint8ClampedArray(width * height);

      for (let index = 0, pixel = 0; index < data.length; index += 4, pixel += 1) {
        gray[pixel] = Math.round(data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114);
      }

      const working = settings.denoise ? smoothGrayscale(gray, width, height) : gray;

      if (settings.thresholdMode === "binary") {
        for (let pixel = 0, index = 0; pixel < working.length; pixel += 1, index += 4) {
          const value = working[pixel] > settings.binaryThreshold ? 255 : 0;
          writePixel(data, index, settings.invert ? 255 - value : value);
        }
      } else if (settings.thresholdMode === "adaptive") {
        const blockSize = settings.adaptiveBlockSize % 2 === 0 ? settings.adaptiveBlockSize + 1 : settings.adaptiveBlockSize;
        const integral = buildIntegralImage(working, width, height);

        for (let y = 0, pixel = 0, index = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1, pixel += 1, index += 4) {
            const localMean = readLocalMean(integral, width, height, x, y, blockSize);
            const value = working[pixel] > localMean - settings.adaptiveC ? 255 : 0;
            writePixel(data, index, settings.invert ? 255 - value : value);
          }
        }
      } else if (settings.grayscale) {
        for (let pixel = 0, index = 0; pixel < working.length; pixel += 1, index += 4) {
          const value = settings.invert ? 255 - working[pixel] : working[pixel];
          writePixel(data, index, value);
        }
      } else if (settings.invert) {
        for (let index = 0; index < data.length; index += 4) {
          data[index] = 255 - data[index];
          data[index + 1] = 255 - data[index + 1];
          data[index + 2] = 255 - data[index + 2];
        }
      }

      context.putImageData(imageData, 0, 0);
    };
    image.src = preview;
  }, [preview, settings]);

  const handleProcess = async () => {
    if (!file) return;
    setError(null);
    setProcessing(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("model", model);
      formData.append("grayscale", String(settings.grayscale));
      formData.append("denoise", String(settings.denoise));
      formData.append("threshold_mode", settings.thresholdMode);
      formData.append("binary_threshold", String(settings.binaryThreshold));
      formData.append("adaptive_block_size", String(settings.adaptiveBlockSize));
      formData.append("adaptive_c", String(settings.adaptiveC));
      formData.append("invert", String(settings.invert));
      formData.append("target_max_dim", String(settings.targetMaxDim));

      const result = await fetchApi<OcrResponse>("/api/ocr", {
        method: "POST",
        body: formData,
      });

      sessionStorage.setItem(
        "lucid:last-result",
        JSON.stringify({ ...result, file_name: file.name, preprocessing: settings }),
      );
      router.push("/result");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "OCR failed");
      setProcessing(false);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 py-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-wrap items-end justify-between gap-5"
      >
        <div>
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-foreground">Upload</p>
          <h1 className="text-5xl font-semibold tracking-normal text-white">
            Tune <span className="font-serif italic font-normal text-accent">preprocessing</span>
          </h1>
        </div>
        <button
          onClick={() => setSettings(defaultSettings)}
          className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm text-foreground transition hover:border-accent/60 hover:text-white"
        >
          <RotateCcw size={15} />
          Reset
        </button>
      </motion.div>

      {error && (
        <div className="mt-7 w-full rounded-md border border-red-500/50 bg-red-500/10 p-4 text-sm text-red-200">
          {error}
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_380px]">
        <section className="grid gap-4">
          {!file ? (
            <DropZone
              isDragging={isDragging}
              onDrag={handleDrag}
              onDrop={handleDrop}
              onFile={selectFile}
            />
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              <PreviewPanel title="Original" file={file} preview={preview} onClear={() => {
                setFile(null);
                setPreview(null);
              }} />
              <div className="min-h-[420px] rounded-md border border-border bg-surface p-4">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.18em] text-foreground">Processed Preview</p>
                    <p className="mt-1 text-sm text-white">Live threshold result</p>
                  </div>
                  <ImageIcon className="text-foreground" size={18} />
                </div>
                {preview ? (
                  <div className="flex min-h-[320px] items-center justify-center overflow-auto rounded-md border border-border bg-background p-4">
                    <canvas ref={canvasRef} className="max-h-[560px] max-w-full object-contain" />
                  </div>
                ) : (
                  <div className="flex min-h-[320px] items-center justify-center rounded-md border border-border bg-background p-6 text-center text-sm text-foreground">
                    PDF live preview runs after OCR. These preprocessing settings will still be sent to the backend.
                  </div>
                )}
              </div>
            </div>
          )}

          {processing && (
            <div className="rounded-md border border-border bg-surface p-6">
              <p className="mb-5 text-xs font-medium uppercase tracking-[0.22em] text-foreground">Extracting</p>
              <div className="h-px w-full overflow-hidden bg-border">
                <div className="h-px w-1/2 animate-lucid-progress bg-accent shadow-[0_0_24px_rgba(139,92,246,0.9)]" />
              </div>
              <p className="mt-5 text-sm text-foreground">
                Sending this preprocessing recipe to {models.find((item) => item.value === model)?.label}.
              </p>
            </div>
          )}
        </section>

        <aside className="h-fit rounded-md border border-border bg-surface p-5">
          <div className="mb-5 flex items-center gap-2">
            <SlidersHorizontal size={16} className="text-white" />
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-foreground">Controls</p>
          </div>

          <ControlGroup title="OCR Engine">
            <label className="relative block">
              <select
                value={model}
                onChange={(event) => setModel(event.target.value as OcrModel)}
                className="h-12 w-full appearance-none rounded-md border border-border bg-background px-4 text-sm text-white outline-none transition hover:border-accent/60 focus:border-accent"
              >
                {models.map((item) => (
                  <option value={item.value} key={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-foreground" size={16} />
            </label>
            <p className="mt-2 text-xs text-foreground">{models.find((item) => item.value === model)?.hint}</p>
          </ControlGroup>

          <ControlGroup title="Preprocessing">
            <div className="grid grid-cols-2 gap-2">
              <Toggle label="Grayscale" checked={settings.grayscale} onChange={(value) => setSettings({ ...settings, grayscale: value })} />
              <Toggle label="Denoise" checked={settings.denoise} onChange={(value) => setSettings({ ...settings, denoise: value })} />
              <Toggle label="Invert" checked={settings.invert} onChange={(value) => setSettings({ ...settings, invert: value })} />
            </div>
          </ControlGroup>

          <ControlGroup title="Threshold">
            <div className="grid grid-cols-3 gap-2">
              {(["none", "binary", "adaptive"] as ThresholdMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setSettings({ ...settings, thresholdMode: mode })}
                  className={`rounded-md border px-3 py-2 text-xs capitalize transition ${
                    settings.thresholdMode === mode
                      ? "border-accent bg-accent/10 text-white"
                      : "border-border bg-background text-foreground hover:border-accent/50 hover:text-white"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            {settings.thresholdMode === "binary" && (
              <Slider
                label="Threshold"
                value={settings.binaryThreshold}
                min={0}
                max={255}
                step={1}
                onChange={(value) => setSettings({ ...settings, binaryThreshold: value })}
              />
            )}

            {settings.thresholdMode === "adaptive" && (
              <>
                <Slider
                  label="Block Size"
                  value={settings.adaptiveBlockSize}
                  min={3}
                  max={99}
                  step={2}
                  onChange={(value) => setSettings({ ...settings, adaptiveBlockSize: value % 2 === 0 ? value + 1 : value })}
                />
                <Slider
                  label="C Offset"
                  value={settings.adaptiveC}
                  min={-20}
                  max={20}
                  step={1}
                  onChange={(value) => setSettings({ ...settings, adaptiveC: value })}
                />
              </>
            )}
          </ControlGroup>

          <ControlGroup title="Output">
            <Slider
              label="Max Dimension"
              value={settings.targetMaxDim}
              min={600}
              max={2000}
              step={100}
              onChange={(value) => setSettings({ ...settings, targetMaxDim: value })}
            />
          </ControlGroup>

          <button
            onClick={handleProcess}
            disabled={!file || processing}
            className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-md bg-white px-5 text-sm font-medium text-black transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100"
          >
            Run OCR
          </button>
        </aside>
      </div>
    </main>
  );
}

function DropZone({
  isDragging,
  onDrag,
  onDrop,
  onFile,
}: {
  isDragging: boolean;
  onDrag: (event: React.DragEvent) => void;
  onDrop: (event: React.DragEvent) => void;
  onFile: (file: File) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      onDragEnter={onDrag}
      onDragLeave={onDrag}
      onDragOver={onDrag}
      onDrop={onDrop}
      className={`group relative flex min-h-[520px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-md border border-dashed transition ${
        isDragging ? "scale-[1.02] border-accent bg-accent/5" : "border-border bg-surface hover:border-accent/60"
      }`}
    >
      <input
        type="file"
        className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
        accept=".pdf,image/png,image/jpeg"
        onChange={(event) => event.target.files?.[0] && onFile(event.target.files[0])}
      />
      <div className="pointer-events-none flex flex-col items-center">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-md border border-border bg-background transition group-hover:scale-[1.02] group-hover:border-accent/60">
          <UploadIcon className="text-white" size={22} />
        </div>
        <p className="text-lg font-medium text-white">Drop a document here</p>
        <p className="mt-2 text-sm text-foreground">Tune preprocessing before OCR</p>
      </div>
    </motion.div>
  );
}

function PreviewPanel({
  title,
  file,
  preview,
  onClear,
}: {
  title: string;
  file: File;
  preview: string | null;
  onClear: () => void;
}) {
  return (
    <div className="min-h-[420px] rounded-md border border-border bg-surface p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-foreground">{title}</p>
          <p className="mt-1 truncate text-sm text-white">{file.name}</p>
        </div>
        <button
          className="rounded-md p-1 text-foreground transition hover:bg-white/5 hover:text-white"
          onClick={onClear}
          aria-label="Clear file"
        >
          <X size={16} />
        </button>
      </div>
      <div className="flex min-h-[320px] items-center justify-center overflow-auto rounded-md border border-border bg-background p-4">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="max-h-[560px] max-w-full object-contain" />
        ) : (
          <div className="flex flex-col items-center text-center">
            <FileIcon className="mb-4 text-accent" size={38} />
            <p className="text-sm text-white">{file.name}</p>
            <p className="mt-2 text-sm text-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
          </div>
        )}
      </div>
    </div>
  );
}

function ControlGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-border py-5 first:border-t-0 first:pt-0">
      <p className="mb-3 text-xs font-medium uppercase tracking-[0.18em] text-foreground">{title}</p>
      {children}
    </div>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`rounded-md border px-3 py-2 text-left text-xs transition ${
        checked ? "border-accent bg-accent/10 text-white" : "border-border bg-background text-foreground hover:text-white"
      }`}
    >
      {label}
    </button>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="mt-4 block">
      <span className="mb-2 flex items-center justify-between text-xs text-foreground">
        <span>{label}</span>
        <span className="font-mono text-white">{value}</span>
      </span>
      <input
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full accent-accent"
      />
    </label>
  );
}

function writePixel(data: Uint8ClampedArray, index: number, value: number) {
  data[index] = value;
  data[index + 1] = value;
  data[index + 2] = value;
}

function smoothGrayscale(source: Uint8ClampedArray, width: number, height: number) {
  const output = new Uint8ClampedArray(source.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let total = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const px = x + dx;
          const py = y + dy;
          if (px >= 0 && px < width && py >= 0 && py < height) {
            total += source[py * width + px];
            count += 1;
          }
        }
      }
      output[y * width + x] = Math.round(total / count);
    }
  }
  return output;
}

function buildIntegralImage(source: Uint8ClampedArray, width: number, height: number) {
  const integral = new Float64Array((width + 1) * (height + 1));
  for (let y = 1; y <= height; y += 1) {
    let rowSum = 0;
    for (let x = 1; x <= width; x += 1) {
      rowSum += source[(y - 1) * width + (x - 1)];
      integral[y * (width + 1) + x] = integral[(y - 1) * (width + 1) + x] + rowSum;
    }
  }
  return integral;
}

function readLocalMean(integral: Float64Array, width: number, height: number, x: number, y: number, blockSize: number) {
  const radius = Math.floor(blockSize / 2);
  const x1 = Math.max(0, x - radius);
  const y1 = Math.max(0, y - radius);
  const x2 = Math.min(width - 1, x + radius);
  const y2 = Math.min(height - 1, y + radius);
  const stride = width + 1;
  const area = (x2 - x1 + 1) * (y2 - y1 + 1);
  const sum =
    integral[(y2 + 1) * stride + (x2 + 1)] -
    integral[y1 * stride + (x2 + 1)] -
    integral[(y2 + 1) * stride + x1] +
    integral[y1 * stride + x1];
  return sum / area;
}
