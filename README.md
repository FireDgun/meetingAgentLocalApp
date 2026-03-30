# MeetingMind

Meeting intelligence platform for recording, transcribing, and AI-analyzing meetings.

## Architecture

- **Backend**: Python 3.11+ / FastAPI / PostgreSQL / SQLAlchemy / Alembic
- **Web Dashboard**: React / TypeScript / Vite / Tailwind CSS
- **Desktop App**: Electron / React / TypeScript / FFmpeg

## Prerequisites

- Python 3.11+
- Node.js 18+
- PostgreSQL 15+
- FFmpeg (for desktop recording)

---

## Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your database URL, API keys, etc.

# Create database
createdb meetingmind

# Run migrations
alembic upgrade head

# Start server
uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`. Swagger docs at `/docs`.

### Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string (asyncpg) |
| `ANTHROPIC_API_KEY` | Anthropic API key for Claude analysis |
| `JWT_SECRET` | Secret key for access tokens |
| `JWT_REFRESH_SECRET` | Secret key for refresh tokens |
| `GROW_API_KEY` | Grow billing API key (optional) |
| `GROW_WEBHOOK_SECRET` | Grow webhook signature secret (optional) |
| `HF_TOKEN` | HuggingFace token for speaker diarization (optional) |
| `FRONTEND_URL` | Frontend URL for CORS |

---

## Web Dashboard Setup

```bash
cd web

# Install dependencies
npm install

# Start dev server
npm run dev
```

Opens at `http://localhost:5173`. Proxies API requests to `http://localhost:8000`.

---

## Desktop App Setup

```bash
cd desktop

# Install dependencies
npm install

# Start development mode (runs Electron + Vite)
npm run dev

# In a separate terminal, start Electron
npm start
```

### Building Desktop App

```bash
cd desktop

# Build for current platform
npm run dist
```

Built packages will be in `desktop/release/`.

---

## Project Structure

```
meetingmind/
  shared/           <- Shared TypeScript types
  backend/          <- Python FastAPI backend
    app/
      models/       <- SQLAlchemy ORM models
      schemas/      <- Pydantic request/response schemas
      routers/      <- API route handlers
      services/     <- Business logic (Whisper, Claude, Grow)
      middleware/    <- JWT auth middleware
    alembic/        <- Database migrations
  web/              <- React web dashboard (Vite)
    src/
      pages/        <- Dashboard, MeetingDetail, Team, Settings
      components/   <- Reusable UI components
      hooks/        <- React hooks (useAuth, useMeetings)
      lib/          <- API client with JWT interceptors
  desktop/          <- Electron desktop app
    src/
      main/         <- Electron main process (recording, IPC, SQLite)
      renderer/     <- React UI (Home, RecordingDetail, Settings)
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/register` | Register new user |
| POST | `/auth/login` | Login, get JWT tokens |
| POST | `/auth/refresh` | Refresh access token |
| POST | `/auth/logout` | Logout |
| GET | `/auth/me` | Get current user |
| POST | `/meetings/upload` | Upload audio for processing |
| GET | `/meetings` | List meetings (filterable) |
| GET | `/meetings/{id}` | Get meeting detail + transcript + analysis |
| GET | `/meetings/{id}/status` | Poll processing status |
| DELETE | `/meetings/{id}` | Delete meeting |
| GET | `/reports/period` | Get period report (daily/weekly/monthly) |
| GET | `/team/computers` | List registered computers |
| POST | `/team/computers` | Register computer |
| GET | `/team/members` | List team members (admin) |
| GET | `/billing/plans` | List available plans |
| GET | `/billing/current` | Current plan + usage |
| POST | `/billing/subscribe` | Subscribe to plan |
| POST | `/billing/webhook` | Grow payment webhook |
| GET | `/health` | Health check |

## Processing Pipeline

1. Audio uploaded -> meeting created (status: `uploaded`)
2. Background: Whisper transcription -> status: `transcribed`
3. Background: Claude analysis -> status: `ready`
4. Desktop polls `/meetings/{id}/status` every 3s
5. On `ready` -> desktop notification + UI update

## Default Plans

| Plan | Meetings/mo | Hours/mo | Price |
|------|-------------|----------|-------|
| Free | 5 | 2 | $0 |
| Starter | 30 | 15 | $29 |
| Pro | 100 | 50 | $79 |
| Enterprise | Unlimited | Unlimited | $199 |
