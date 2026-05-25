import os
import json
import uuid
import logging
from typing import Optional
from dotenv import load_dotenv

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)s  %(name)s  %(message)s",
)
logger = logging.getLogger(__name__)

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, field_validator
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.genai.types import Content, Part
from agent import root_agent

# ── App ──────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="Advanced AI Interview Question Generator",
    description="Generates tailored interview questions with answers and tips.",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── ADK setup ────────────────────────────────────────────────────────────────
session_service = InMemorySessionService()
runner = Runner(
    app_name="interview-question-generator",
    agent=root_agent,
    session_service=session_service,
)

# ── Schema ───────────────────────────────────────────────────────────────────
VALID_EXPERIENCE = {"Fresher", "Junior", "Mid-level", "Senior", "Lead"}
VALID_DIFFICULTY = {"Easy", "Medium", "Hard"}

class QuestionRequest(BaseModel):
    role: str
    experience: str
    topic: str
    difficulty: str
    resume_text: Optional[str] = None

    @field_validator("role", "topic")
    @classmethod
    def not_empty(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Field must not be empty")
        return v

    @field_validator("experience")
    @classmethod
    def valid_experience(cls, v: str) -> str:
        v = v.strip()
        if v not in VALID_EXPERIENCE:
            raise ValueError(f"experience must be one of: {', '.join(sorted(VALID_EXPERIENCE))}")
        return v
    
    @field_validator("difficulty")
    @classmethod
    def valid_difficulty(cls, v: str) -> str:
        v = v.strip()
        if v not in VALID_DIFFICULTY:
            raise ValueError(f"difficulty must be one of: {', '.join(sorted(VALID_DIFFICULTY))}")
        return v

class QuestionItem(BaseModel):
    question: str
    answer: str
    tip: str
    difficulty: str

class QuestionResponse(BaseModel):
    questions: list[QuestionItem]

# ── Routes ────────────────────────────────────────────────────────────────────
@app.get("/health")
def health():
    return {"status": "healthy", "service": "advanced-interview-gen"}

@app.post("/generate-questions", response_model=QuestionResponse)
async def generate_questions(req: QuestionRequest):
    resume_part = f"\nResume Text: {req.resume_text}" if req.resume_text else ""
    prompt = (
        f"Generate exactly 5 {req.difficulty} level interview questions for a {req.experience} {req.role} on {req.topic}."
        f"{resume_part}\n"
        "Provide Question, Answer, Tip, and Difficulty for each."
    )
    
    logger.info("Generating questions | role=%s level=%s difficulty=%s resume=%s", 
                req.role, req.experience, req.difficulty, "yes" if req.resume_text else "no")

    session_id = str(uuid.uuid4())

    try:
        await session_service.create_session(
            app_name="interview-question-generator",
            user_id="default",
            session_id=session_id,
        )
    except Exception as e:
        logger.error("Session creation failed: %s", e)
        raise HTTPException(status_code=500, detail="Failed to create session")

    resp_text = ""
    try:
        for event in runner.run(
            user_id="default",
            session_id=session_id,
            new_message=Content(role="user", parts=[Part(text=prompt)]),
        ):
            if (
                getattr(event, "author", "") != "user"
                and getattr(event, "content", None)
                and getattr(event.content, "parts", None)
            ):
                for part in event.content.parts:
                    if getattr(part, "text", None):
                        resp_text += part.text

        resp_text = resp_text.strip()
        
        # Strip markdown fences
        if resp_text.startswith("```"):
            resp_text = resp_text.split("\n", 1)[-1]
        if "```" in resp_text:
            resp_text = resp_text[: resp_text.rfind("```")]

        data = json.loads(resp_text.strip())
        
        # If model returned array directly instead of {questions: []}
        if isinstance(data, list):
            return {"questions": data[:5]}
            
        return {"questions": data.get("questions", [])[:5]}

    except json.JSONDecodeError as e:
        logger.error("JSON parse error: %s | raw=%s", e, resp_text)
        raise HTTPException(status_code=500, detail=f"Failed to parse model output. Raw: {resp_text[:100]}...")
    except Exception as e:
        logger.error("Unexpected error: %s", e)
        raise HTTPException(status_code=500, detail=str(e))

# ── Static Files (Frontend) ──────────────────────────────────────────────────
# Mount the assets directory (Vite builds assets into /assets)
if os.path.exists("static/assets"):
    app.mount("/assets", StaticFiles(directory="static/assets"), name="assets")

@app.get("/{full_path:path}")
async def serve_frontend(full_path: str):
    # If the request matches a file in the static folder, serve it
    static_file = os.path.join("static", full_path)
    if os.path.isfile(static_file):
        return FileResponse(static_file)
    # Otherwise, serve index.html (standard for SPAs)
    return FileResponse("static/index.html")
