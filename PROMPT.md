You are a senior full-stack engineer and system architect.

Your task is to build a **production-ready OCR web application** called:

# 🚀 LUCID — AI Document Engine

This is NOT a prototype.

The application must be:

* Clean
* Modular
* Scalable
* Deployable
* Visually premium

The product should feel like a modern high-end AI tool.

---

# 🎯 PRODUCT GOAL

LUCID transforms messy documents (images and PDFs) into:

* Clean extracted text
* Structured OCR output
* Visually grounded results using bounding boxes

Users should be able to:

* Upload files
* Select OCR models manually
* View extracted text and OCR regions visually

This is a lightweight OCR-focused product.

---

# ⚠️ NON-GOALS (STRICT)

Do NOT include:

* Authentication
* Login/signup
* Database
* Payment systems
* LLMs/GPT/Gemini
* Heavy OCR models
* Microservices architecture

Keep the application lean and focused.

---

# 🧱 SYSTEM ARCHITECTURE

Frontend (Next.js)
↓
Backend (FastAPI)
↓
OCR Service Layer
↓
Temporary File Storage

---

# ⚙️ TECH STACK (STRICT)

Frontend:

* Next.js 14+ (App Router)
* TailwindCSS
* Framer Motion
* Zustand (optional)

Backend:

* FastAPI
* Python 3.11+

OCR & Processing:

* OpenCV
* Tesseract
* EasyOCR
* DocTR

Other:

* Docker (mandatory)

---

# 📂 PROJECT STRUCTURE

Root folders:

/frontend
/backend

Use modular architecture and separation of concerns.

---

# 🔌 BACKEND REQUIREMENTS

# 1. OCR PIPELINE (MANDATORY)

Flow:

1. Upload file
2. Validate file type + size
3. Save temporarily
4. Preprocess image using OpenCV:

   * grayscale
   * denoise
   * adaptive threshold
   * deskew
   * resize normalization
5. Run selected OCR engine
6. Normalize OCR output
7. Return structured response

---

# 2. SUPPORTED FILE TYPES

Accept:

* PDF
* PNG
* JPG
* JPEG

Max size:

* 10MB

---

# 3. OCR MODEL LAYER

Implement separate OCR modules:

/models/
tesseract.py
easyocr.py
doctr.py

Each must expose:

run_ocr(image) → standardized output

---

# 4. OCR MODEL SELECTION (IMPORTANT)

The frontend MUST allow users to manually select OCR engines:

Options:

* Tesseract
* EasyOCR
* DocTR

The selected model is sent to backend.

Backend must dynamically run the chosen model.

---

# 5. STANDARD OCR RESPONSE FORMAT

Return:

{
"text": "...",
"words": [
{
"text": "Invoice",
"bbox": [x1, y1, x2, y2],
"confidence": 0.92
}
],
"model_used": "tesseract",
"processing_time": 1.23
}

---

# 6. STRUCTURED EXTRACTION (LIGHTWEIGHT)

Add optional invoice extraction endpoint:

POST /api/extract/invoice

Extract:

* invoice_number
* date
* total_amount

Use:

* Regex
* Keyword heuristics

No LLMs.

---

# 7. API ENDPOINTS

POST /api/ocr
POST /api/extract/invoice

---

# 8. FILE HANDLING

* Store uploads temporarily
* Use unique filenames
* Clean temporary files automatically

---

# 9. SECURITY

* Validate MIME types
* Limit file size
* Sanitize filenames
* Configure CORS

---

# 10. PERFORMANCE

OCR should complete within:

* 5–8 seconds

UI must show processing state.

Avoid blocking UI.

---

# 11. API DOCUMENTATION

Expose Swagger docs at:
/docs

---

# 🎨 FRONTEND REQUIREMENTS (CRITICAL)

# DESIGN PHILOSOPHY

Premium Editorial UI:

* Minimal
* Spacious
* Calm
* Cinematic
* High-end feel

Inspired by:

* Vercel
* Linear
* Editorial portfolios

Avoid:

* Generic dashboards
* Bootstrap-style layouts
* Dense UI

---

# TYPOGRAPHY SYSTEM (STRICT)

Primary Font:

* Inter

Accent Font:

* Playfair Display (italic only)

Rules:

Hero H1:

* 64px
* Inter semi-bold
* Exactly 1–2 words in Playfair italic

Body:

* 16px
* Color: #a1a1aa

Labels:

* Uppercase
* 12px

Data/JSON:

* JetBrains Mono

---

# COLOR SYSTEM

Background:

* #0a0a0a

Surface:

* #111111

Borders:

* #222222

Accent:

* Subtle purple radial glow

---

# ANIMATION SYSTEM (Framer Motion)

Entrance:

* Fade-in
* y: 20 → 0
* Duration: 0.8s
* Cubic bezier:
  [0.16, 1, 0.3, 1]

Hover:

* Scale 1.02
* Border glow

List/Card reveal:

* Staggered 0.05s

Animations must feel:

* Smooth
* Premium
* Subtle

Avoid:

* Bouncy motion
* Over-animation

---

# PAGES

/
/upload
/result

---

# LANDING PAGE

Include:

* Large editorial hero section
* Serif italic accent words
* Subtle animated radial glow
* CTA button:
  "Try OCR"

---

# UPLOAD PAGE

Include:

* Drag-and-drop upload zone
* Dashed border
* Glow on hover
* File preview
* OCR model selector dropdown

Model selector UI must feel premium.

---

# PROCESSING STATE

Do NOT use traditional spinner.

Instead:

* Thin animated horizontal progress line
* Smooth loading transitions
* Subtle pulsing effect

---

# RESULT PAGE (KEY FEATURE)

50/50 split layout.

LEFT:

* Document preview
* Bounding box overlays
* Zoom support

RIGHT:

* Extracted OCR text
* Structured OCR cards
* JSON view toggle

---

# INTERACTIONS (IMPORTANT)

Hovering text/data card:
→ highlights bounding box

Clicking bounding box:
→ highlights corresponding text block

Transitions must feel smooth.

---

# RESPONSIVE DESIGN

Mobile:

* Stack vertically
* Preview on top
* OCR data below

---

# ERROR HANDLING

Use elegant toast notifications:

* Dark background
* Soft red border
* Minimal design

---

# EMPTY STATE

Show:

* Large upload CTA
* Calm centered layout

---

# 🐳 DOCKER (MANDATORY)

Provide:

* Backend Dockerfile
* Frontend Dockerfile
* docker-compose.yml

The application must run with:

docker-compose up

---

# 🧪 TESTING

Include:

* Basic API tests
* OCR endpoint test

---

# 📌 CODE QUALITY RULES

* Modular code
* Clean naming
* Environment variables
* Reusable components
* Comments where necessary

Avoid:

* Monolithic files
* Hardcoded values

---

# 🚀 FINAL DELIVERABLE

Deliver:

* Fully working frontend
* Fully working backend
* OCR integrations
* Docker setup
* README with setup instructions

---

# 🧠 EXECUTION STRATEGY

Build step-by-step:

1. Backend setup
2. OCR pipeline
3. OCR model integrations
4. API endpoints
5. Frontend UI
6. Result interactions
7. Dockerization

Do NOT skip steps.

---

# 🎯 FINAL GOAL

The application must feel like:

* A premium AI OCR product
* Carefully designed
* Fast and modern
* Ready to showcase publicly

If UI feels generic:
→ redesign it.

If code feels messy:
→ refactor it.

Aim for production quality.
