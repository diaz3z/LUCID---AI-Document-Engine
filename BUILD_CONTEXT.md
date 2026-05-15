# LUCID - AI Document Engine Build Context

This is the current handoff/context file for `C:\Projects\OCR-Pipeline`.

LUCID is now a lean OCR web app, not a SaaS dashboard. It has no auth, no login, no database, no payments, no API keys, and no PaddleOCR.

## Current Product

LUCID transforms uploaded documents into:

- user-tuned preprocessing previews
- extracted OCR text
- word-level OCR regions with pixel-space bounding boxes
- downloadable extracted text and JSON output
- a processed preview image that the frontend uses for bbox overlays

Supported uploads:

- PDF
- PNG
- JPG / JPEG
- max 10MB

Supported OCR engines:

- TesseractOCR
- EasyOCR
- DocTR

Removed engines:

- PaddleOCR was intentionally removed end to end because it caused install/runtime issues and is no longer wanted.

## Current Architecture

```text
frontend Next.js app
  -> backend FastAPI API
  -> OCR service layer
  -> temporary upload handling + processed preview files
```

There is no database layer in the active app.

## Runtime Pages

Frontend routes:

- `/` landing page
- `/upload` upload and OCR model selection
- `/result` latest OCR result view from `sessionStorage`

Removed old routes:

- `/login`
- `/dashboard`
- `/result/[id]`

## Backend API

FastAPI app entrypoint:

- `backend/app/main.py`

Endpoints:

- `GET /health`
- `POST /api/ocr`
- Swagger docs at `/docs`

`POST /api/ocr` expects multipart form data:

- `file`: uploaded document
- `model`: `tesseract`, `easyocr`, `doctr`, or `auto`

Response shape:

```json
{
  "text": "...",
  "words": [
    {
      "text": "Sample",
      "bbox": [10, 20, 90, 42],
      "confidence": 0.92
    }
  ],
  "model_used": "tesseract",
  "processing_time": 1.23,
  "preview_url": "/files/example.preview.jpg"
}
```

There is currently no reasoning, invoice extraction, or bill-specific parsing layer. The app is a general OCR text extractor.

## Important OCR Notes

Preprocessing lives in:

- `backend/app/ocr/preprocess.py`

Current preprocessing controls:

- grayscale
- denoise
- threshold mode: `none`, `binary`, `adaptive`
- binary threshold slider
- adaptive block size slider
- adaptive C offset slider
- invert toggle
- resize normalization

Users tune preprocessing on `/upload` before running OCR. Image uploads get a live browser-side canvas preview; PDFs use the same selected backend settings when OCR runs, but do not currently have a browser-side PDF preprocessing preview.

Do not rotate, deskew, auto-orient, or otherwise geometrically transform the image. This was changed because deskew could rotate documents 90 degrees and produce OCR output from the wrong orientation. Bounding boxes must match the processed preview image the user sees on the result page.

OCR routing lives in:

- `backend/app/ocr/router.py`

Model modules:

- `backend/app/ocr/models/tesseract.py`
- `backend/app/ocr/models/easyocr.py`
- `backend/app/ocr/models/doctr.py`

Default `auto` behavior:

- low-quality image -> EasyOCR
- otherwise -> TesseractOCR

Tesseract requires the native `tesseract` binary. The Python package `pytesseract` is only a wrapper.

## Key Backend Files

- `backend/app/main.py`: FastAPI app, CORS, static `/files` mount
- `backend/app/api/routes/ocr.py`: upload validation, temp file handling, OCR endpoint
- `backend/app/services/ocr_service.py`: PDF/image decoding, preprocessing, model execution, preview saving, normalization
- `backend/app/utils/files.py`: filename/MIME validation
- `backend/app/storage/local.py`: local preview file storage
- `backend/requirements.txt`: backend Python dependencies

## Key Frontend Files

- `frontend/app/page.tsx`: editorial landing page
- `frontend/app/upload/page.tsx`: drag/drop upload, OCR model selector, live preprocessing preview, threshold controls, progress line
- `frontend/app/result/page.tsx`: 50/50 preview/data UI, bbox overlays, zoom, text/JSON toggle, `.txt`/`.pdf` downloads
- `frontend/app/components/NavBar.tsx`: minimal nav
- `frontend/lib/api.ts`: API helper
- `frontend/app/globals.css`: Tailwind theme and progress animation
- `frontend/eslint.config.mjs`: ESLint flat config bridge for Next

## Docker

Root compose file:

- `docker-compose.yml`

Services:

- `backend` on port `8000`
- `frontend` on port `3000`

No Postgres service is present or needed.

Run:

```bash
docker-compose up --build
```

## Local Development

Recommended Python:

- Python 3.11.x

Example:

```bash
conda create -n lucid-ocr python=3.11
conda activate lucid-ocr
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```

TesseractOCR Windows setup:

1. Download the standard Windows installer from UB Mannheim:
   - `https://github.com/UB-Mannheim/tesseract/wiki`
2. Install to:
   - `C:\Program Files\Tesseract-OCR`
3. Add that folder to the global System `Path` environment variable:
   - open Start Menu and search `Environment Variables`
   - click `Edit the system environment variables`
   - click `Environment Variables...`
   - under `System variables`, edit `Path`
   - add `C:\Program Files\Tesseract-OCR`
   - click OK through all dialogs
4. Restart terminal, PowerShell, command prompt, or VSCode.
5. Verify:
   - `tesseract --version`

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Open:

- frontend: `http://localhost:3000`
- backend docs: `http://localhost:8000/docs`

## Native Dependencies

For local TesseractOCR:

- Windows: install Tesseract OCR from UB Mannheim and add `C:\Program Files\Tesseract-OCR` to global System `Path`
- Linux: `sudo apt-get install tesseract-ocr`
- Docker backend image installs Tesseract automatically

For PDF support:

- backend Docker image installs `poppler-utils`
- local development may need Poppler installed separately depending on OS

## Tests And Checks

Backend tests:

```bash
cd backend
pytest
```

Useful syntax/import smoke check:

```bash
cd backend
python -m compileall app tests
```

Frontend:

```bash
cd frontend
npm run lint
npm run build
```

Recently passing checks:

- `python -m compileall app tests`
- `npm run lint`
- `npm run build`

## Known Notes

- The repo is not currently a git repository in this workspace, so `git status` is unavailable.
- Uploaded processed preview files may accumulate in `backend/uploads`; this is expected local runtime output.
- `backend/package-lock.json` appears in the backend folder but is not part of the Python backend architecture.
- Heavy OCR packages can download models on first use, especially EasyOCR and DocTR.
- If TesseractOCR fails with PATH errors, install the native Tesseract binary.
- Root `.gitignore` ignores dependencies, build outputs, env files, Python caches, local DBs, and generated upload previews before GitHub upload.

## Current File Shape

Expected backend app shape:

```text
backend/app/
  api/routes/ocr.py
  core/config.py
  ocr/preprocess.py
  ocr/router.py
  ocr/models/tesseract.py
  ocr/models/easyocr.py
  ocr/models/doctr.py
  schemas/ocr.py
  services/ocr_service.py
  storage/local.py
  utils/files.py
  main.py
```

Expected frontend app shape:

```text
frontend/app/
  components/NavBar.tsx
  page.tsx
  upload/page.tsx
  result/page.tsx
  layout.tsx
  globals.css
```

## Recent Changes Summary

- Converted app from old SaaS-style build to lean OCR-only app.
- Removed auth, login, dashboard, database, SQLAlchemy, Alembic, API keys, usage limits.
- Removed PaddleOCR from requirements, backend model router, frontend UI, and docs.
- Removed geometry-altering deskew/rotation from preprocessing.
- Added clear Tesseract missing-binary error messaging.
- Fixed DocTR input handling by encoding image bytes before passing to DocTR.
- Result view now uses `sessionStorage` instead of document IDs.
- Added user-controlled preprocessing before OCR, including a live canvas preview for image uploads.
- Removed invoice/bill extraction. Result page is now a general text extractor with text/JSON download as `.txt` or `.pdf`.

## Next Sensible Steps

- Recreate the Python 3.11 environment and run `pip install -r backend/requirements.txt`.
- Verify each remaining OCR engine locally:
  - TesseractOCR
  - EasyOCR
  - DocTR
- Test a PDF upload after Poppler is available locally or via Docker.
- Consider adding automatic cleanup for old preview files in `backend/uploads`.
- Consider showing engine-specific setup hints in the upload page when an engine dependency fails.
- Consider adding PDF live preview with PDF.js if tuning PDFs in-browser becomes important.
