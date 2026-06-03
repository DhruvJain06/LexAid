import os
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

app = FastAPI(
    title="LexAid API",
    description="AI Legal Aid Platform for Indian Citizens — RAG-powered legal information and lawyer consultations.",
    version="1.0.0",
    docs_url="/api-docs",
    redoc_url="/api-redoc",
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Import and register routers
from api.auth import router as auth_router
from api.chat import router as chat_router
from api.consult import router as consult_router
from api.docs import router as docs_router

app.include_router(auth_router, prefix="/auth", tags=["Authentication"])
app.include_router(chat_router, prefix="/chat", tags=["Chat"])
app.include_router(consult_router, tags=["Consultation"])
app.include_router(docs_router, prefix="/docs-list", tags=["Documents"])


@app.get("/", tags=["Health"])
def health_check():
    return {"status": "LexAid API is running"}
