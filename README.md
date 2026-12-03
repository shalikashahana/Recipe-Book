# Recipe Book

**Pick a dish, open the book, cook with an AI tutor beside you.**

Recipe Book is a 3D recipe discovery platform with normal and healthy (low-oil/low-ghee) dish variations, nutrition breakdowns, curated YouTube tutorials, and a recipe-grounded AI cooking tutor.

> Current phase: **Step 0 — Project Setup** (architecture shell, design system tokens, `/design` style guide, and frontend ↔ backend `/health` check).

## Project Structure

```text
recipe book/
├── frontend/    # React + Vite (JavaScript), Tailwind CSS v4, R3F/Drei, GSAP, Lenis, Framer Motion, Firebase
├── backend/     # Python FastAPI API, CORS config, /health endpoint, env config
├── scripts/     # Future content, embedding, and YouTube sync scripts
├── docs/        # Project specifications (REQUIREMENTS.md)
└── README.md
```

## Quick Start

### 1. Run the Backend (FastAPI)

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

On macOS / Linux, activate the virtual environment with `source venv/bin/activate`.

Optional: copy `backend/.env.example` to `backend/.env` and fill in your credentials. The backend starts cleanly even without `.env` values.

Health check endpoint: `http://localhost:8000/health` → `{"status": "ok"}`.

### 2. Run the Frontend (React + Vite)

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Optional: copy `frontend/.env.example` to `frontend/.env` and fill in your Firebase web config and `VITE_API_URL=http://localhost:8000`. The frontend starts cleanly even with empty env values and defaults API requests to `http://localhost:8000`.

Open `http://localhost:5173` in your browser:
- `/` — Entrance placeholder with live backend connection badge
- `/home` — Landing placeholder
- `/design` — Hidden design system & interactive state guide
