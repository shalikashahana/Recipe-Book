# Recipe Book Backend (FastAPI)

API server for Recipe Book. Keeps all secret keys (Gemini, YouTube, Supabase service key, Firebase Admin) safely off the frontend.

## Setup (Python Virtual Environment)

> Do not commit the `venv/` directory to Git. It is already listed in `.gitignore`.

### 1. Create a virtual environment

```powershell
cd backend
python -m venv venv
```

### 2. Activate the virtual environment

- **Windows (PowerShell):**
  ```powershell
  .\venv\Scripts\Activate.ps1
  ```
- **Windows (Command Prompt):**
  ```cmd
  venv\Scripts\activate.bat
  ```
- **macOS / Linux:**
  ```bash
  source venv/bin/activate
  ```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment variables (optional for Step 0)

Copy `.env.example` to `.env` and add your keys later. The app starts cleanly even when `.env` is missing or empty.

### 5. Run the development server

```bash
uvicorn app.main:app --reload --port 8000
```

Test health endpoint: `http://localhost:8000/health` → `{"status": "ok"}`.
