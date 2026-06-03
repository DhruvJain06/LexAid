# ⚖️ LexAid — AI Legal Aid Platform for India

> **Equal Justice for Every Indian** — Free AI-powered legal information platform aligned with UN SDG 16.3

LexAid provides Indian citizens with grounded legal information using Retrieval-Augmented Generation (RAG), AI-powered case triage, a verified lawyer marketplace, and secure private consultation rooms.

---

## 🏗️ Architecture

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router) + TypeScript + Glassmorphism CSS |
| Backend | FastAPI (Python 3.12+) |
| LLM | Cerebras API (Llama 3.1 8B) — streaming |
| Vector Store | ChromaDB + sentence-transformers (all-MiniLM-L6-v2) |
| Database | SQLite via SQLAlchemy ORM |
| Auth | JWT (python-jose) + bcrypt |

---

## 📁 Project Structure

```
LexAid/
├── backend/                  # FastAPI backend
│   ├── api/
│   │   ├── auth.py           # Register, Login, JWT endpoints
│   │   ├── chat.py           # RAG streaming chat (SSE)
│   │   ├── consult.py        # Triage, lawyers, booking, rooms, audit, dashboard
│   │   └── docs.py           # List available legal acts
│   ├── ingestion/
│   │   ├── seed_demo.py      # Master setup script (run this first!)
│   │   ├── seed_knowledge.py # Embeds 6 Indian legal acts into ChromaDB
│   │   └── seed_lawyers.py   # Seeds 10 verified lawyer profiles
│   ├── models/
│   │   ├── database.py       # SQLAlchemy engine + Base + get_db()
│   │   ├── user.py           # User model
│   │   ├── lawyer.py         # Lawyer model
│   │   ├── consultation.py   # Consultation model
│   │   └── session.py        # Session model
│   ├── rag/
│   │   ├── pipeline.py       # Full RAG pipeline + triage + audit
│   │   ├── retriever.py      # ChromaDB retriever
│   │   └── llm_client.py     # Cerebras streaming client wrapper
│   ├── .env                  # API keys (copy from .env.example)
│   ├── requirements.txt
│   └── main.py               # FastAPI app entry point
├── frontend/                 # Next.js 14 frontend
│   ├── app/
│   │   ├── page.tsx          # Landing page
│   │   ├── login/page.tsx    # Auth (Login + Register)
│   │   ├── chat/page.tsx     # RAG chat with streaming
│   │   ├── consult/page.tsx  # AI Legal Triage
│   │   ├── consult/results/  # Lawyer marketplace
│   │   ├── consult/room/     # Private consultation rooms
│   │   └── dashboard/        # Lawyer dashboard
│   ├── components/
│   │   ├── Navbar.tsx
│   │   ├── ChatMessage.tsx   # Chat bubble with citations
│   │   ├── LawyerCard.tsx    # Lawyer profile card
│   │   └── TriageForm.tsx    # Case description form
│   ├── lib/
│   │   └── api.ts            # All typed API calls
│   └── styles/
│       └── globals.css       # Glassmorphism design system
├── data/                     # Auto-created: SQLite DB + ChromaDB
├── README.md
└── .gitignore
```

---

## 🚀 Quick Start

### Prerequisites

- Python 3.12+
- Node.js 18+
- A [Cerebras](https://cloud.cerebras.ai/) API key (free tier available)

### 1. Configure Environment

```bash
cd LexAid/backend
cp .env .env.backup   # backup the template
nano .env             # or any text editor
```

Set your API key in `backend/.env`:
```
CEREBRAS_API_KEY=your_actual_cerebras_api_key_here
SECRET_KEY=your-random-secret-key-here
```

### 2. Install Backend Dependencies

```bash
cd LexAid/backend
pip install -r requirements.txt
```

> **Note:** `sentence-transformers` will download the `all-MiniLM-L6-v2` model (~90 MB) on first run. Subsequent runs are instant.

### 3. Seed the Demo Environment

```bash
cd LexAid/backend
python ingestion/seed_demo.py
```

This will:
- Create SQLite tables in `data/lexaid.db`
- Embed 36 legal chunks from 6 Indian Acts into ChromaDB (`data/chroma_db/`)
- Insert 10 verified lawyer profiles

Expected output:
```
== LexAid — Demo Environment Setup ==
✅ Database tables created.
✅ Inserted 36 legal chunks across 6 acts.
✅ Inserted 10 verified lawyer profiles.
✅ LexAid demo environment ready!
```

### 4. Start the Backend

```bash
cd LexAid/backend
uvicorn main:app --reload --port 8000
```

API will be available at `http://localhost:8000`
Interactive docs at `http://localhost:8000/api-docs`

### 5. Start the Frontend

In a new terminal:

```bash
cd LexAid/frontend
npm install
npm run dev
```

Frontend available at `http://localhost:3000`

---

## 🎯 Feature Walkthrough

### 💬 RAG Legal Chat (`/chat`)
- Ask any question about Indian law
- Receives streaming AI answers grounded in 6 legal acts
- Citations panel shows source Act + Section + snippet
- Quick prompt chips for common questions

### 🔍 AI Legal Triage (`/consult`)
- Describe your problem in natural language
- AI classifies into: Criminal Law / Property Law / Family Law / Consumer Law / RTI
- Shows confidence score and case summary
- Navigate directly to matched lawyers

### 👩‍⚖️ Lawyer Marketplace (`/consult/results`)
- Verified lawyers ranked by match score
- Circular progress indicator for match percentage
- Verified badges, experience, Bar Council IDs
- One-click booking creates a private consultation room

### 🔒 Consultation Room (`/consult/room/[roomId]`)
- Anonymous room ID (UUID-based)
- Real-time message exchange between client and lawyer
- **Guardian Audit**: scans transcript for off-platform bypass attempts
- AI generates professional case brief
- End consultation to mark complete

### 📋 Lawyer Dashboard (`/dashboard`)
- Auth-guarded (lawyer role only)
- Stats: Total cases, Active, Completed, Avg match score
- Urgent queue sorted by priority
- Click any row to expand case brief

---

## 📚 Knowledge Base

The RAG system contains representative chunks from:

| Act | Domain |
|---|---|
| Consumer Protection Act, 2019 | Consumer Law |
| Indian Penal Code (IPC), 1860 | Criminal Law |
| Right to Information Act, 2005 | RTI |
| Code of Criminal Procedure (CrPC) | Criminal Law |
| Hindu Marriage Act, 1955 | Family Law |
| Transfer of Property Act, 1882 | Property Law |

---

## 🔌 API Reference

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register new user |
| POST | `/auth/login` | Login, get JWT |
| GET | `/auth/me` | Current user info |
| POST | `/chat/stream` | SSE streaming RAG chat |
| POST | `/consult/triage` | AI case classification |
| GET | `/consult/lawyers` | Get lawyers by domain |
| POST | `/consult/book` | Book a consultation |
| GET | `/consult/room/{id}` | Get room details |
| POST | `/consult/room/{id}/message` | Add message to transcript |
| POST | `/consult/room/{id}/audit` | Run Guardian Audit |
| POST | `/consult/room/{id}/end` | End consultation |
| GET | `/dashboard/queue` | Lawyer's active queue |
| GET | `/dashboard/all` | All consultations |
| GET | `/docs-list/list` | Available legal acts |
| GET | `/` | Health check |

Full OpenAPI docs: `http://localhost:8000/api-docs`

---

## 🔐 Security

- Passwords: bcrypt hashed, minimum 8 characters
- JWT tokens: HS256, 24-hour expiry
- Role-based access: Lawyer-only routes verified via JWT claims
- Room IDs: UUIDs (anonymous, opaque)
- CORS: Restricted to `http://localhost:3000`

---

## 🌐 SDG Alignment

LexAid is designed to support **UN Sustainable Development Goal 16.3**:
> *"Promote the rule of law at the national and international levels and ensure equal access to justice for all."*

By providing free, AI-powered legal information grounded in actual Indian legislation, LexAid helps bridge the justice gap for millions of citizens who cannot afford legal counsel.

---

## 📄 Disclaimer

LexAid provides general legal **information** only, not legal **advice**. The information provided does not create a lawyer-client relationship. For specific legal matters, always consult a qualified advocate.

---

## 🛠️ Development Notes

- Re-run `python ingestion/seed_demo.py` to reset and re-seed the database
- ChromaDB is stored at `data/chroma_db/` — delete this folder to clear vectors
- SQLite database is at `data/lexaid.db`
- The sentence-transformers model is cached by HuggingFace in `~/.cache/`
