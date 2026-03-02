# AI Chat Gateway

> A production-ready full-stack AI chat application — streams responses from a self-hosted Ollama model on RunPod through a secure Spring Boot WebFlux gateway.

![Java](https://img.shields.io/badge/Java-17-red)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.4.0-6db33f)
![Spring AI](https://img.shields.io/badge/Spring%20AI-1.0.0-6db33f)
![Next.js](https://img.shields.io/badge/Next.js-15.1.0-black)
![React](https://img.shields.io/badge/React-19-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6)
![License](https://img.shields.io/badge/license-MIT-blue)

---

## 🧩 Overview

AI Chat Gateway is a monorepo pairing a **Next.js 15** chat UI with a **Spring Boot 3.4 + WebFlux** backend gateway. The gateway handles JWT authentication, per-user rate limiting, and streams responses token-by-token to the browser using Server-Sent Events (SSE). All requests are proxied through the gateway to an **Ollama instance running on a RunPod GPU pod** — your RunPod endpoint URL never touches the browser.

---

## ✨ Features

- **Secure gateway** — RunPod endpoint URL lives only in the backend; the browser never sees it
- **JWT authentication** — 24-hour HS256 tokens, validated on every request via a reactive `WebFilter`
- **Real-time token streaming** — SSE over a POST endpoint, consumed via the browser `Fetch` + `ReadableStream` API
- **RunPod Ollama backend** — connects to any Ollama-compatible model on a RunPod GPU pod via the pod proxy URL
- **Rate limiting** — 20 requests / minute per authenticated user (Bucket4j 8.x); returns `HTTP 429` + `Retry-After: 60`
- **Markdown rendering** — assistant replies render tables, lists, blockquotes, and fenced code blocks with Prism syntax highlighting
- **Protected routes** — Next.js Edge middleware redirects unauthenticated users to `/login`
- **Docker-ready** — multi-stage `Dockerfile` for both services; `docker compose up --build` starts the full stack

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend framework | Next.js 15.1 (App Router) |
| Frontend language | TypeScript 5.7 |
| Styling | Tailwind CSS 3.4 |
| Markdown rendering | react-markdown 9 + remark-gfm 4 |
| Code highlighting | react-syntax-highlighter 15 (Prism / oneDark) |
| Backend framework | Spring Boot 3.4.0 + Spring WebFlux |
| Backend language | Java 17 |
| Build tool | Gradle 8.11 |
| AI integration | Spring AI 1.0.0 (OpenAI-compatible client) |
| LLM runtime | Ollama on RunPod GPU pod |
| Authentication | JJWT 0.12.6 (HS256) |
| Rate limiting | Bucket4j 8.10.1 |
| Containerization | Docker (eclipse-temurin:17, node:20-alpine) |

---

## 📋 Prerequisites

| Tool | Minimum Version | Notes |
|------|----------------|-------|
| Java JDK | 17 | Required for local backend dev |
| Node.js | 20 | Required for local frontend dev |
| Docker + Docker Compose | 24 / 2.x | Required for containerized run |
| RunPod account | — | [runpod.io](https://runpod.io) — GPU pod to run Ollama |

---

## ☁️ RunPod Ollama Setup

### 1. Deploy an Ollama pod on RunPod

1. Log in to [runpod.io](https://runpod.io) and go to **Pods**
2. Click **+ Deploy** and search for the **Ollama** template (or use template ID `ollama`)
3. Select a GPU (e.g. RTX 4090 or A40) and deploy
4. Wait for the pod to reach **Running** state

### 2. Pull your model inside the pod

Open the pod terminal (via the RunPod dashboard) and pull the model you want:

```bash
ollama pull llama3.2
# or
ollama pull qwen2.5-coder
# or any model from https://ollama.com/library
```

Verify it's loaded:

```bash
ollama list
```

### 3. Find your pod proxy URL

In the RunPod dashboard, click **Connect** on your pod. Look for the **HTTP Service** entry on port **11434**. It will look like:

```
https://<your-pod-id>-11434.proxy.runpod.net
```

Your `OLLAMA_BASE_URL` is that URL **without** `/v1` — Spring AI appends it automatically:

```
https://<your-pod-id>-11434.proxy.runpod.net
```

> **Note:** RunPod pod proxy URLs are publicly reachable. If you need access control, enable RunPod's **Secure Endpoints** option in the pod settings — this requires an `Authorization: Bearer <runpod-api-key>` header, which you set via `OLLAMA_API_KEY`.

---

## 🚀 Getting Started

### 1. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and fill in your RunPod values:

```bash
OLLAMA_BASE_URL=https://<your-pod-id>-11434.proxy.runpod.net/v1
OLLAMA_API_KEY=dummy          # or your RunPod API key if secure endpoints is on
OLLAMA_MODEL_NAME=llama3.2    # must match what you pulled with "ollama pull"
JWT_SECRET=<random-32+-char-string>
APP_PASSWORD=<your-password>
```

### 2a. Run locally (two terminals)

**Terminal 1 — Backend**

```bash
cd backend
./gradlew bootRun
# Windows: gradlew.bat bootRun
```

Backend starts on **http://localhost:8080**.

**Terminal 2 — Frontend**

```bash
cd frontend
npm install
npm run dev
```

Frontend starts on **http://localhost:3000**.

### 2b. Run with Docker Compose

```bash
docker compose up --build
```

Docker builds both images, waits for the backend health check, then starts the frontend.

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8080 |
| Health check | http://localhost:8080/actuator/health |

---

## Configuration

All configuration is driven by environment variables. Copy `.env.example` → `.env`:

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OLLAMA_BASE_URL` | Yes | — | RunPod pod proxy root URL — **no `/v1`** (e.g. `https://<pod-id>-11434.proxy.runpod.net`) |
| `OLLAMA_API_KEY` | No | `dummy` | Set to your RunPod API key if secure endpoints is enabled, otherwise leave as `dummy` |
| `OLLAMA_MODEL_NAME` | No | `llama3.2` | Model tag as shown by `ollama list` inside the pod |
| `JWT_SECRET` | Yes | — | HS256 signing secret — **must be ≥ 32 ASCII characters** |
| `APP_USERNAME` | No | `admin` | Login username |
| `APP_PASSWORD` | No | `changeme` | Login password |
| `CORS_ALLOWED_ORIGINS` | No | `http://localhost:3000` | Comma-separated allowed origins |
| `NEXT_PUBLIC_API_URL` | No | `http://localhost:8080` | Backend base URL (used server-side in rewrites) |

---

## 📖 Usage

1. Open **http://localhost:3000** — you are redirected to `/login`
2. Enter your credentials (default: `admin` / `changeme`)
3. After login you land on `/chat`
4. Type a message and press **Enter** (or click the send button)
5. The assistant reply streams in token-by-token with a blinking cursor
6. Code blocks are syntax-highlighted; markdown tables and lists render correctly
7. Click **Sign out** to clear the session

### curl verification

```bash
# 1. Get a JWT
curl -s -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"changeme"}'
# → {"token":"eyJ..."}

# 2. Stream a response from Ollama on RunPod
export T=eyJ...
curl -X POST http://localhost:8080/api/chat/stream \
  -H "Authorization: Bearer $T" \
  -H "Content-Type: application/json" \
  -d '{"message":"Explain reactive streams briefly"}'
# → event:token
# → data:Reactive
# → ...
# → event:done
# → data:[DONE]

# 3. Confirm rate limiting (run 21+ times rapidly)
# → HTTP 429  Retry-After: 60
```

---

## 🗂 Project Structure

```
ChatBotUI/
├── .env.example                          ← Environment variable template
├── docker-compose.yml                    ← Orchestrates both services
│
├── backend/                              ← Spring Boot 3.4 + WebFlux
│   ├── build.gradle                      ← Dependencies (Spring AI OpenAI-compatible client)
│   ├── settings.gradle
│   ├── gradlew / gradlew.bat             ← Gradle wrapper (no install needed)
│   ├── Dockerfile                        ← Multi-stage: JDK build → JRE runtime
│   └── src/main/
│       ├── java/com/chatbot/gateway/
│       │   ├── GatewayApplication.java   ← Entry point
│       │   ├── config/
│       │   │   ├── SecurityConfig.java   ← @EnableWebFluxSecurity + CORS
│       │   │   └── AiClientsConfig.java  ← Builds ChatClient → RunPod Ollama
│       │   ├── controller/
│       │   │   ├── AuthController.java   ← POST /auth/login
│       │   │   └── ChatController.java   ← POST /api/chat/stream (SSE)
│       │   ├── service/
│       │   │   ├── ModelRouterService.java  ← Delegates to VllmService
│       │   │   └── VllmService.java         ← Streams from Ollama via Spring AI
│       │   ├── security/
│       │   │   ├── JwtUtil.java             ← Generate / validate HS256 tokens
│       │   │   ├── JwtAuthWebFilter.java    ← @Order(1) Bearer token extractor
│       │   │   └── RateLimitWebFilter.java  ← @Order(2) 20 req/min per user
│       │   └── model/
│       │       ├── ChatRequest.java          ← {message} record
│       │       ├── AuthRequest.java          ← {username, password} record
│       │       └── AuthResponse.java         ← {token} record
│       └── resources/
│           └── application.yml              ← All app config
│
└── frontend/                             ← Next.js 15 (App Router)
    ├── package.json
    ├── next.config.ts                    ← standalone output + /api/* rewrite
    ├── tailwind.config.ts
    ├── tsconfig.json
    ├── Dockerfile                        ← Multi-stage: build → standalone runtime
    └── src/
        ├── middleware.ts                 ← Edge: cookie-based route protection
        ├── app/
        │   ├── layout.tsx                ← Root layout + global CSS
        │   ├── page.tsx                  ← Redirects / → /chat
        │   ├── login/page.tsx            ← Login form
        │   └── chat/page.tsx             ← Main chat page (state + streaming)
        ├── components/
        │   ├── ChatWindow.tsx            ← Scrollable message list
        │   ├── MessageBubble.tsx         ← Markdown + Prism code highlighting
        │   └── InputBar.tsx              ← Auto-resize textarea + send button
        └── lib/
            ├── api.ts                    ← fetch() SSE client + login helper
            └── auth.ts                   ← JWT localStorage + auth cookie helpers
```

---

## 🔌 API Reference

### `POST /auth/login`

Authenticates the user and returns a JWT.

**Request**
```json
{ "username": "admin", "password": "changeme" }
```

**Response `200 OK`**
```json
{ "token": "eyJhbGciOiJIUzI1NiJ9..." }
```

---

### `POST /api/chat/stream`

Streams a response from Ollama as Server-Sent Events. Requires a valid Bearer JWT.

**Headers**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request**
```json
{ "message": "Explain reactive streams" }
```

**Response — `text/event-stream`**
```
event: token
data: Reactive

event: token
data:  streams are...

event: done
data: [DONE]
```

**Error responses**

| Status | Cause |
|--------|-------|
| `401 Unauthorized` | Missing or invalid JWT |
| `429 Too Many Requests` | Rate limit exceeded (20 req/min); includes `Retry-After: 60` header |
| `400 Bad Request` | Blank message |

---

### `GET /actuator/health`

Returns application health. No authentication required.

```json
{ "status": "UP" }
```

---

## 🏗 Architecture

```
Browser (port 3000)
    │
    │  POST /api/chat/stream  (fetch + ReadableStream)
    ▼
Next.js Edge Middleware
    │  Reads chat_authenticated cookie → redirect if absent
    │
    │  /api/* rewrite (next.config.ts)
    ▼
Spring Boot Gateway (port 8080)
    │
    ├── JwtAuthWebFilter   (@Order 1) — validates Bearer token
    ├── RateLimitWebFilter (@Order 2) — 20 req/min per user (Bucket4j)
    │
    ▼
VllmService (Spring AI OpenAiChatModel)
    │
    ▼
RunPod GPU Pod — Ollama
    https://<pod-id>-11434.proxy.runpod.net/v1
```

---

## 🧪 Testing

```bash
# Backend unit tests
cd backend && ./gradlew test

# Frontend lint
cd frontend && npm run lint
```

---

## 🚢 Deployment

### Docker Compose

```bash
docker compose up --build -d
docker compose logs -f
docker compose down
```

### Production checklist

- [ ] Set `JWT_SECRET` to a randomly generated string of ≥ 32 characters
- [ ] Change `APP_PASSWORD` from the default `changeme`
- [ ] Set `CORS_ALLOWED_ORIGINS` to your actual frontend domain
- [ ] Set `NEXT_PUBLIC_API_URL` to your backend's public URL
- [ ] Enable RunPod **Secure Endpoints** on the pod if it's internet-facing and set `OLLAMA_API_KEY`
- [ ] Consider placing the backend behind a reverse proxy (nginx / Caddy) with TLS

---

## 📄 License

MIT
