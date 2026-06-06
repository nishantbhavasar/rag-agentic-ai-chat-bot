# AI Jujutsu Sensei

An intelligent RAG (Retrieval Augmented Generation) application that teaches Japanese Jujutsu using your personal PDF knowledge base. Built with LangChain, LangGraph, Gemini, ChromaDB, MongoDB, and React.

---

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Technology Stack](#technology-stack)
4. [Project Structure](#project-structure)
5. [Prerequisites](#prerequisites)
6. [Installation](#installation)
7. [Configuration](#configuration)
8. [Running the Application](#running-the-application)
9. [PDF Ingestion Pipeline](#pdf-ingestion-pipeline)
10. [RAG Pipeline Flow](#rag-pipeline-flow)
11. [LangGraph Agent Workflow](#langgraph-agent-workflow)
12. [API Reference](#api-reference)
13. [HTTP Streaming (SSE)](#http-streaming-sse)
14. [Gemini Free Tier Limits](#gemini-free-tier-limits)
14. [Database Schema](#database-schema)
15. [Frontend Pages](#frontend-pages)
16. [Security Features](#security-features)
17. [Deployment Guide](#deployment-guide)
18. [Troubleshooting](#troubleshooting)

---

## Overview

**AI Jujutsu Sensei** behaves like a professional Jujutsu instructor. It answers questions about:

- Japanese Jujutsu techniques, throws, locks, chokes
- Grappling, self-defense, kata, randori
- Training methods, belt systems, philosophy, and history
- Content from your uploaded PDF documents

Questions outside the Jujutsu domain are politely refused.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React)                         │
│  Login │ Register │ Dashboard │ Chat │ Profile │ Settings       │
│  Socket.IO Client ──────────────────────────────────────────────│
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTP + WebSocket
┌────────────────────────────▼────────────────────────────────────┐
│                     BACKEND (Express + Socket.IO)               │
│  Auth │ Chat Sessions │ Messages │ Documents │ Rate Limiting    │
└───────┬──────────────────────────────┬──────────────────────────┘
        │                              │
        ▼                              ▼
┌───────────────┐              ┌───────────────────┐
│   MongoDB     │              │  LangGraph Agent  │
│  Users        │              │  (LangChain)      │
│  Chats        │              └─────────┬─────────┘
│  Messages     │                        │
│  Documents    │                        ▼
└───────────────┘              ┌───────────────────┐
                               │  ChromaDB         │
                               │  Vector Store     │
                               │  (Gemini Embeddings)│
                               └───────────────────┘
                                        ▲
                                        │
                               ┌────────┴─────────┐
                               │  PDF Ingestion   │
                               │  documents/*.pdf │
                               └──────────────────┘
```

---

## Technology Stack

| Layer | Tools |
|-------|-------|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Zustand, Axios, React Markdown, Framer Motion, Socket.IO Client |
| **Backend** | Node.js, Express, TypeScript, Socket.IO, JWT, Multer, Morgan, Helmet, CORS, Zod |
| **AI** | LangChain, LangGraph, Google Gemini (chat + embeddings) |
| **Vector DB** | ChromaDB (Docker) |
| **Database** | MongoDB (Docker) |
| **Infrastructure** | Docker Compose |

> **Important:** Gemini is accessed only through LangChain providers — never called directly in business logic.

---

## Project Structure

```
simple-rag-system/
├── client/                    # React frontend
│   ├── src/
│   │   ├── components/        # UI and chat components
│   │   ├── pages/             # Login, Register, Chat, etc.
│   │   ├── store/             # Zustand state (auth, chat, theme)
│   │   ├── lib/               # API client, Socket.IO, utilities
│   │   └── hooks/             # Custom React hooks
│   └── package.json
│
├── server/                    # Express backend
│   ├── src/
│   │   ├── ai/                # LangChain + LangGraph RAG pipeline
│   │   │   ├── config/        # Gemini model setup
│   │   │   ├── graph/         # LangGraph agent workflow
│   │   │   ├── ingestion/     # PDF ingestion (text + Vision OCR)
│   │   │   │   ├── pdfIngestion.ts    # Orchestrator
│   │   │   │   ├── pdfDetector.ts     # Text vs scanned detection
│   │   │   │   ├── textPdfLoader.ts   # Text-based PDF extraction
│   │   │   │   ├── visionOcrLoader.ts # Gemini Vision OCR
│   │   │   │   ├── pdfPageRenderer.ts # PDF → PNG rendering
│   │   │   │   ├── ocrCache.ts        # Disk cache for OCR results
│   │   │   │   └── ocrPrompt.ts       # Martial arts OCR prompt
│   │   │   ├── retriever/     # ChromaDB retriever
│   │   │   ├── memory/        # Conversation memory
│   │   │   ├── vectorstore/   # ChromaDB integration
│   │   │   ├── cache/         # Query cache
│   │   │   └── prompts/       # System prompts
│   │   ├── controllers/       # Request handlers
│   │   ├── services/          # Business logic
│   │   ├── models/            # MongoDB schemas
│   │   ├── routes/            # API routes
│   │   ├── middleware/        # Auth, validation, security
│   │   ├── socket/            # Socket.IO streaming
│   │   └── scripts/           # CLI ingestion script
│   └── package.json
│
├── documents/                 # Place your Jujutsu PDFs here
├── docker-compose.yml         # MongoDB + ChromaDB
├── .env                       # Environment variables
└── README.md                  # This file
```

---

## Prerequisites

- **Node.js** 18+ and npm
- **Docker** and Docker Compose
- **Google Gemini API Key** — get one at [Google AI Studio](https://aistudio.google.com/)

---

## Installation

### 1. Clone and install dependencies

```bash
cd simple-rag-system
npm run install:all
```

### 2. Configure environment

Copy the example env file and add your Gemini API key:

```bash
cp .env.example .env
# Edit .env and set GOOGLE_API_KEY=your_key_here
```

Also create the client env:

```bash
cp client/.env.example client/.env
```

### 3. Start Docker services

```bash
npm run docker:up
```

This starts:
- **MongoDB** on port `27017` (volume: `mongodb_data`)
- **ChromaDB** on port `8000` (volume: `chromadb_data`)

### 4. Add PDF documents

Place your Jujutsu PDF files in the `documents/` folder:

```
documents/
├── jujutsu-book-1.pdf
├── jujutsu-book-2.pdf
└── jujutsu-book-3.pdf
```

### 5. Ingest PDFs into ChromaDB

```bash
npm run ingest
```

This scans PDFs, chunks text, generates Gemini embeddings, and stores vectors in ChromaDB. Duplicate files (same hash) are skipped automatically.

### 6. Start the application

```bash
npm run dev
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:5000 |
| Health check | http://localhost:5000/api/health |

---

## Configuration

All settings live in `.env`:

| Variable | Description | Default |
|----------|-------------|---------|
| `GOOGLE_API_KEY` | Gemini API key | — |
| `PORT` | Server port | `5000` |
| `CLIENT_URL` | Frontend URL for CORS | `http://localhost:5173` |
| `JWT_SECRET` | Access token secret | — |
| `JWT_REFRESH_SECRET` | Refresh token secret | — |
| `MONGO_URI` | MongoDB connection string | See `.env.example` |
| `CHROMA_URL` | ChromaDB URL | `http://localhost:8000` |
| `CHROMA_COLLECTION` | Vector collection name | `jujutsu_knowledge` |
| `GEMINI_CHAT_MODEL` | Chat model | `gemini-2.5-flash` |
| `GEMINI_VISION_MODEL` | Vision OCR model for scanned PDFs | `gemini-2.5-flash` |
| `GEMINI_EMBEDDING_MODEL` | Embedding model | `gemini-embedding-001` |
| `CHUNK_SIZE` | PDF chunk size | `1000` |
| `CHUNK_OVERLAP` | Chunk overlap | `200` |
| `RETRIEVAL_TOP_K` | Chunks retrieved per query | `5` |
| `PDF_TEXT_THRESHOLD` | Min chars to treat PDF as text-based | `200` |
| `OCR_PAGE_DELAY_MS` | Delay between Vision API calls (rate limits) | `1000` |
| `OCR_ENABLED` | Enable Gemini Vision OCR for scanned PDFs | `true` |
| `OCR_CACHE_DIR` | Disk cache for OCR page text | `.cache/ocr` |

---

## Running the Application

```bash
# Start Docker (MongoDB + ChromaDB)
npm run docker:up

# Development (server + client together)
npm run dev

# Server only
npm run dev:server

# Client only
npm run dev:client

# Ingest PDFs
npm run ingest

# Force re-ingest (e.g. after OCR upgrade or empty prior ingest)
npm run ingest:force

# Production build
npm run build

# Stop Docker
npm run docker:down
```

---

## PDF Ingestion Pipeline

The pipeline automatically detects **text-based** vs **scanned/image** PDFs and routes them accordingly.

```
documents/*.pdf
       │
       ▼
  Scan folder
       │
       ▼
  Compute SHA-256 hash
       │
       ▼
  Skip if already ingested (same hash)
  Use --force to re-ingest unchanged files
       │
       ▼
  Detect PDF type (pdf-parse text length)
       │
       ├── Text-based PDF (≥ PDF_TEXT_THRESHOLD chars)
       │         │
       │         ▼
       │    Extract text per page (pdf-parse)
       │
       └── Scanned / image PDF
                 │
                 ▼
            Render each page to PNG
                 │
                 ▼
            Gemini Vision OCR (LangChain)
            Extract structured text + diagram descriptions
                 │
                 ▼
            Cache OCR text on disk (server/.cache/ocr)
       │
       ▼
  Split into chunks (RecursiveCharacterTextSplitter)
       │
       ▼
  Generate embeddings (Gemini gemini-embedding-001)
       │
       ▼
  Store in ChromaDB with metadata:
    • filename, page, source, chapter, section
    • extractionMethod (text | vision_ocr)
    • isScannedDocument
       │
       ▼
  Record in MongoDB documents collection
```

### Text vs Scanned PDF Detection

| PDF Type | Detection | Extraction Method |
|----------|-----------|-------------------|
| Text-based (selectable text) | Total extracted text ≥ 200 chars | `pdf-parse` (fast, no API cost) |
| Scanned / image-only | Total extracted text < 200 chars | Gemini Vision OCR per page |

Mixed PDFs that are mostly scans are processed fully via Vision OCR (document-level detection).

### Gemini Vision OCR (Free Tier)

- Uses the same `GOOGLE_API_KEY` and `gemini-2.5-flash` model via LangChain
- **Free on Google AI Studio** with rate limits (RPM/RPD)
- OCR runs **once at ingest time**, not on every chat query
- Each scanned page = 1 Vision API call; a 150-page book ≈ 150 calls
- Throttled by `OCR_PAGE_DELAY_MS` (default 1s between pages) to avoid 429 errors
- Extracted page text is **cached on disk** so re-ingest with same hash skips Vision calls

**What Vision extracts from martial arts pages:**
- Visible text and Japanese technique names
- Diagram and body posture descriptions
- Technique step sequences marked as `[IMAGE: description]`

### CLI Commands

```bash
# Normal ingest (skips unchanged files)
npm run ingest

# Force re-ingest all PDFs (use after OCR upgrade or empty prior ingest)
npm run ingest:force

# Or from server directory
cd server && npm run ingest -- --force
```

Example output:

```
✓ jujutsu-book-1.pdf: ingested (vision_ocr, 142 pages, 890 chunks)
  Vision API calls: 142
○ jujutsu-book-2.pdf: skipped (unchanged)
✓ jujutsu-book-3.pdf: ingested (text, 64 pages, 210 chunks)
```

**API endpoint:**

```http
POST /api/documents/ingest?force=true
Authorization: Bearer <token>
```

---

## RAG Pipeline Flow

```
User Question
      │
      ▼
Query Classifier (Jujutsu or not?)
      │
      ├── Non-Jujutsu → Polite refusal
      │
      └── Jujutsu Query
              │
              ▼
         Retriever (ChromaDB + Gemini Embeddings)
              │
              ▼
         Relevance Checker
              │
              ├── Irrelevant → Ask to rephrase
              │
              └── Relevant
                      │
                      ▼
              Response Generator (Gemini Chat + System Prompt + Context)
                      │
                      ▼
              Memory Manager (save to MongoDB)
                      │
                      ▼
              Stream tokens via Socket.IO
                      │
                      ▼
              Response with Source Citations
```

---

## LangGraph Agent Workflow

The agent is defined in `server/src/ai/graph/jujutsuAgent.ts`:

| Node | Purpose |
|------|---------|
| **classify** | Determines if query is Jujutsu-related |
| **refuse** | Returns polite refusal for off-topic queries |
| **retrieve** | Fetches relevant chunks from ChromaDB |
| **checkRelevance** | Validates context quality |
| **generate** | Streams answer using Gemini + retrieved context |
| **irrelevant** | Handles low-relevance retrieval results |

**System prompt rules:**
- Answer only from PDF knowledge + traditional Jujutsu principles
- Never hallucinate techniques
- Cite sources when possible
- Encourage safe practice and supervision

---

## API Reference

Base URL: `http://localhost:5000/api`

### Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/auth/register` | Create account | No |
| POST | `/auth/login` | Login | No |
| POST | `/auth/logout` | Logout | Yes |
| POST | `/auth/refresh` | Refresh access token | No |
| GET | `/auth/profile` | Get user profile | Yes |
| PATCH | `/auth/profile` | Update profile | Yes |

**Register / Login request:**

```json
{
  "name": "Student Name",
  "email": "student@example.com",
  "password": "password123"
}
```

**Response:**

```json
{
  "user": { "id": "...", "name": "...", "email": "..." },
  "accessToken": "eyJ...",
  "refreshToken": "eyJ..."
}
```

### Chat Sessions

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/chat/create` | Create new chat | Yes |
| GET | `/chat/list?page=1&limit=20&search=` | List chats | Yes |
| GET | `/chat/:id` | Get chat session | Yes |
| PATCH | `/chat/:id` | Rename or pin chat | Yes |
| DELETE | `/chat/:id` | Delete chat | Yes |

**Update chat:**

```json
{ "title": "Throwing Techniques", "pinned": true }
```

### Messages

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/message/send` | Send message (non-streaming) | Yes |
| GET | `/message/history/:chatId?page=1&limit=50` | Get message history | Yes |

**Send message:**

```json
{
  "sessionId": "chat_session_id",
  "content": "Explain osoto gari"
}
```

### Documents

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/documents/ingest` | Trigger PDF ingestion | Yes |
| GET | `/documents` | List ingested documents | Yes |

### Health

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Server health check |

---

## HTTP Streaming (SSE)

Chat uses **Server-Sent Events (SSE)** over a normal HTTP POST — no WebSocket or Socket.IO needed.

```http
POST /api/message/stream
Authorization: Bearer <token>
Content-Type: application/json

{ "sessionId": "...", "content": "Explain osoto gari" }
```

### SSE Events

| Event | Payload | Description |
|-------|---------|-------------|
| `start` | `{ streamId }` | Stream started |
| `token` | `{ token }` | Single streamed text chunk |
| `end` | `{ message, sources, refused, aborted }` | Stream finished |
| `error` | `{ error, isQuotaError }` | Error with user-friendly message |

Stop streaming: abort the fetch request on the client (Stop button).

---

## Gemini Free Tier Limits

Google AI Studio free tier is **strictly limited**. Your error showed:

| Limit | Your account (`gemini-2.5-flash`) |
|-------|-----------------------------------|
| Requests per day (RPD) | **20** |
| Requests per minute (RPM) | ~10 |

**When quota is exceeded:** API returns `429 Too Many Requests`. Daily limits reset at **midnight Pacific Time**.

**Recommended for free tier:** use `gemini-2.5-flash-lite` in `.env` (higher limits — up to ~1000 RPD on many accounts).

| Model | Typical free RPD | Typical free RPM |
|-------|------------------|------------------|
| `gemini-2.5-flash-lite` | ~250–1000 | ~30 |
| `gemini-2.5-flash` | ~20–250 (varies by account) | ~10 |

Check your exact limits: [Google AI Studio → Rate Limits](https://aistudio.google.com/) or [ai.dev/rate-limit](https://ai.dev/rate-limit)

**This project uses 1 Gemini call per chat message** (keyword classification + heuristic relevance — no extra LLM calls). OCR ingest uses 1 Vision call per PDF page.

---

## Database Schema

### MongoDB Collections

**users**
```
_id, name, email, password (hashed), refreshToken, createdAt
```

**chat_sessions**
```
_id, userId, title, pinned, createdAt, updatedAt
```

**messages**
```
_id, sessionId, role (user|assistant|system|error), content, sources[], createdAt
```

**documents**
```
_id, filename, hash (SHA-256), ingestedAt
extractionMethod (text | vision_ocr | mixed)
pageCount, ocrPagesProcessed
```

### ChromaDB

- Collection: `jujutsu_knowledge`
- Embeddings: Gemini `gemini-embedding-001`
- Metadata per chunk: `filename`, `page`, `source`, `chapter`, `section`

---

## Frontend Pages

| Page | Route | Description |
|------|-------|-------------|
| Login | `/login` | User authentication |
| Register | `/register` | Account creation |
| Dashboard | `/dashboard` | Stats and recent chats |
| Chat | `/chat` | Main ChatGPT-style interface |
| Profile | `/profile` | Edit user profile |
| Settings | `/settings` | Theme, document ingestion, shortcuts |

### Chat Features

- Create, rename, delete, search, and pin chats
- Streaming responses with live typing effect
- Markdown rendering
- Copy and retry responses
- Stop generation mid-stream
- Source citations (PDF name + page + chapter)
- Dark / light mode
- Auto-scroll

---

## Security Features

| Feature | Implementation |
|---------|----------------|
| Helmet | HTTP security headers |
| CORS | Restricted to `CLIENT_URL` |
| Rate limiting | Global, auth, and chat limiters |
| JWT | Access + refresh token flow |
| Input validation | Zod schemas on all endpoints |
| Prompt injection guard | Pattern detection on user input |
| RAG context sanitization | Strips dangerous patterns from retrieved text |
| Password hashing | bcrypt (12 rounds) |

---

## Deployment Guide

### Production checklist

1. Set strong `JWT_SECRET` and `JWT_REFRESH_SECRET`
2. Set `NODE_ENV=production`
3. Use managed MongoDB (Atlas) or secure self-hosted instance
4. Run ChromaDB with persistent volumes
5. Build frontend: `npm run build:client`
6. Build backend: `npm run build:server`
7. Serve frontend static files via Nginx or CDN
8. Run backend with PM2 or Docker:

```bash
cd server && npm start
```

### Docker production tips

- Use Docker secrets for credentials
- Enable MongoDB authentication
- Restrict ChromaDB network access
- Set up reverse proxy (Nginx) with HTTPS
- Configure log rotation

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| MongoDB connection failed | Run `npm run docker:up` and check `MONGO_URI` |
| ChromaDB connection failed | Ensure ChromaDB container is healthy on port 8000 |
| No PDF answers | Run `npm run ingest` after adding PDFs; for scanned PDFs use `npm run ingest:force` |
| Scanned PDF empty after ingest | PDF was likely ingested before OCR upgrade — run `npm run ingest:force` |
| Vision OCR rate limit (429) | Increase `OCR_PAGE_DELAY_MS` (e.g. 2000); retry ingest |
| Slow OCR ingest | Expected for large scanned books; OCR runs once and is cached in `server/.cache/ocr` |
| Gemini quota 429 error | Daily free limit hit — wait until midnight PT or switch to `gemini-2.5-flash-lite` |
| 401 Unauthorized | Token expired — login again or use refresh token |
| Empty chat responses | Check server logs; ensure documents are ingested |
| Socket not connecting | Verify `VITE_API_URL` matches backend URL |

### Useful commands

```bash
# Check Docker container status
docker compose ps

# View MongoDB logs
docker logs jujutsu-mongodb

# View ChromaDB logs
docker logs jujutsu-chromadb

# Test health endpoint
curl http://localhost:5000/api/health
```

---

## License

MIT — use freely for learning and personal projects.

---

Built with LangChain · LangGraph · Google Gemini · ChromaDB · MongoDB · React
