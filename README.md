# PrepWise AI: Graduate Interview Question Generator

PrepWise AI is a full-stack, AI-powered interview preparation platform. It generates tailored interview questions with detailed model answers and professional tips using **Google Gemini** and the **Google ADK**.

## ✨ Features
- **Smart Generation**: 5 tailored questions based on Role, Experience, and Topic.
- **Resume Tailoring**: Upload a PDF/Text resume to get personalized questions based on your background.
- **Detailed Insights**: Each question includes a professional model answer and an interview tip.
- **Difficulty Settings**: Easy, Medium, or Hard for tailored challenges.
- **PDF Export**: Download your prep set as a professional PDF.
- **Unified Deployment**: Frontend and Backend served from a single Cloud Run URL.

---

## 📂 Project Structure
```
prepinter/
├── backend/            # FastAPI + Google ADK Service
│   ├── main.py        # Core API logic & Static file serving
│   ├── agent.py       # Gemini Agent definition
│   ├── static/        # Compiled React frontend (built dist)
│   ├── requirements.txt
│   └── Dockerfile
└── frontend/           # React + Tailwind UI
    ├── src/
    ├── package.json
    └── tailwind.config.js
```

---

## 🚀 Local Development

### 1. Backend Setup
1. `cd backend`
2. `pip install -r requirements.txt`
3. Create a `.env` file and add:
   ```env
   GOOGLE_API_KEY=your_gemini_api_key
   ```
4. Run: `uvicorn main:app --reload`
   *API will be available at `http://localhost:8000`*

### 2. Frontend Setup
1. `cd frontend`
2. `npm install`
3. Run: `npm run dev`
   *App will be available at `http://localhost:5173`*

---

## ☁️ Deployment to Google Cloud Run (Single Link)

To deploy both the frontend and backend to a single public URL:

### 1. Build the Frontend
From the `frontend/` folder:
```bash
npm run build
```

### 2. Copy Assets to Backend
Copy the `dist/` contents to `backend/static/`:
```powershell
# Windows (PowerShell)
New-Item -ItemType Directory -Force -Path ..\backend\static
Copy-Item -Path .\dist\* -Destination ..\backend\static -Recurse -Force
```

### 3. Deploy Unified Backend
From the `backend/` folder:
```powershell
gcloud config set project [YOUR_PROJECT_ID]
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com

gcloud run deploy prepwise-ai-agent `
  --source . `
  --region us-central1 `
  --allow-unauthenticated `
  --set-env-vars GOOGLE_API_KEY=[YOUR_API_KEY]
```

---

## 🐙 Push to GitHub

Prepare your project for GitHub:

1. **Initialize Git**:
   ```bash
   git init
   ```
2. **Add .gitignore**:
   Ensure `node_modules`, `__pycache__`, and `.env` files are ignored.
3. **Commit & Push**:
   ```bash
   git add .
   git commit -m "Initial commit: Unified PrepWise AI project"
   git branch -M main
   git remote add origin https://github.com/[YOUR_USERNAME]/prepwise-ai.git
   git push -u origin main
   ```

---

## 🧪 Testing the API
**Endpoint:** `POST /generate-questions`
```json
{
  "role": "Python Developer",
  "experience": "Fresher",
  "topic": "FastAPI",
  "difficulty": "Medium"
}
```

**Curl Command (PowerShell):**
```powershell
curl.exe -X POST "https://[YOUR_URL]/generate-questions" -H "Content-Type: application/json" -d '{\"role\": \"Python Dev\", \"topic\": \"FastAPI\", \"experience\": \"Fresher\", \"difficulty\": \"Easy\"}'
```

---
Built with ❤️ using FastAPI, Google ADK, Gemini, React, and Tailwind CSS.
