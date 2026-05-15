# LUCID - AI Document Engine

Premium OCR web application for images and PDFs. LUCID lets users tune preprocessing, extracts text, returns normalized OCR regions, overlays bounding boxes on the processed document preview, and downloads text or JSON output.

## Features

- Upload PDF, PNG, JPG, and JPEG files up to 10MB
- Tune preprocessing before OCR with live image preview
- Choose TesseractOCR, EasyOCR, or DocTR
- Inspect extracted text and word-level bounding boxes
- Download extracted text or JSON output as `.txt` or `.pdf`

## Run with Docker

```bash
docker-compose up --build
```

Open:

- Frontend: `http://localhost:3000`
- Backend docs: `http://localhost:8000/docs`

## Local Development

Backend:

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Recommended Python version: **Python 3.11.x**.

```bash
conda create -n lucid-ocr python=3.11
conda activate lucid-ocr
```

## Tesseract OCR Setup On Windows

Tesseract requires the native OCR binary, not just the Python package. This is the most common reason Tesseract fails locally on Windows.

### Step 1: Install Tesseract OCR

Tesseract cannot be compiled easily on Windows. Use the standard pre-compiled binaries from the UB Mannheim University project:

- Download: [UB-Mannheim/tesseract](https://github.com/UB-Mannheim/tesseract/wiki)

Install it to the default location if possible:

```text
C:\Program Files\Tesseract-OCR
```

### Step 2: Configure System PATH

You must add the installation directory to your global Environment Variables.

1. Open the Windows Start Menu and search for `Environment Variables`.
2. Click `Edit the system environment variables`.
3. Click the `Environment Variables...` button.
4. Under `System variables`, find and double-click `Path`.
5. Click `New` and paste:

```text
C:\Program Files\Tesseract-OCR
```

6. Click `OK` on all windows.
7. Completely restart your command prompt, PowerShell, terminal, or VSCode instance.

Check it works:

```bash
tesseract --version
```

Linux:

```bash
sudo apt-get install tesseract-ocr
```

Docker installs Tesseract automatically in the backend image.

## Frontend Development

Frontend:

```bash
cd frontend
npm install
npm run dev
```

## API

- `POST /api/ocr` with multipart `file` and `model`

Supported OCR models:

- `tesseract`
- `easyocr`
- `doctr`

Supported uploads: PDF, PNG, JPG, JPEG up to 10MB.

OCR preprocessing fields accepted by `/api/ocr`:

- `grayscale`: `true` / `false`
- `denoise`: `true` / `false`
- `threshold_mode`: `none`, `binary`, or `adaptive`
- `binary_threshold`: `0-255`
- `adaptive_block_size`: odd integer, `3-99`
- `adaptive_c`: `-20` to `20`
- `invert`: `true` / `false`
- `target_max_dim`: output max dimension

## Tests

```bash
cd backend
pytest
```
