# Job Scheduler

A distributed, robust, and scalable job scheduling platform built with Node.js, Express, React, Redis, BullMQ, and PostgreSQL. 

The Job Scheduler is designed to reliably execute asynchronous background jobs, handle retries with exponential backoff, and provide a sleek real-time monitoring dashboard for system administrators and developers.

## Why it Exists
In modern microservice architectures, executing heavy background tasks (like sending emails, processing webhooks, or generating reports) synchronously can bottleneck API performance and lead to poor user experiences. Job Scheduler decouples these tasks from your main application thread, ensuring that failures are retried safely, resources are used efficiently, and developers have full visibility into the job lifecycle.

---

## Architecture Overview

The system is split into two main components:
1. **Backend API & Workers:** A Node.js service that exposes RESTful endpoints to create and manage jobs, and worker processes that consume jobs from the queues.
2. **Frontend Dashboard:** A React + Vite SPA that provides real-time insights, metrics, and controls over the job queues.

### Job Scheduling Flow
1. **Creation**: An API request is made to `POST /api/jobs` containing the job payload and type.
2. **Queuing**: The backend validates the request and enqueues it into the respective Redis-backed BullMQ queue.
3. **Processing**: Background worker processes continuously poll the queues and pick up pending jobs.
4. **Execution**: The worker executes the specific job logic (e.g., sending an email via SMTP or making an HTTP POST for a webhook).
5. **Completion**: Upon success, the job is marked as completed. The result is logged into the PostgreSQL database for historical tracking.

### Worker Flow & Queuing Design (Redis + BullMQ)
The platform heavily utilizes **Redis** for fast, in-memory queue management, powered by **BullMQ**.
We define three distinct queues to prevent noisy-neighbor problems:
- `email-jobs`
- `webhook-jobs`
- `report-jobs`

### Retry and Failure Handling
Network requests fail. That's a given. To handle this:
- **Exponential Backoff**: Failed jobs are automatically retried up to 3 times, with increasing delays between attempts (e.g., 1s, 2s, 4s).
- **Dead Letter Queue (DLQ)**: If a job exhausts all its retry attempts, it is moved to a Dead Letter Queue. Administrators can manually inspect and requeue these jobs from the dashboard.
- **State Machine**: Jobs transition through a strict state machine (`created` -> `queued` -> `running` -> `completed` / `failed` -> `dead_letter`).

---

## Tech Stack

**Backend**
- JavaScript (Node.js / ESM)
- Express.js
- BullMQ (Queue Management)
- Redis (Queue Datastore)
- PostgreSQL (Persistent Job Storage & History)

**Frontend**
- JavaScript (React / Vite)
- Tailwind CSS / Vanilla CSS
- Recharts (Metrics visualization)

**Infrastructure**
- Docker & Docker Compose
- Prometheus & Grafana (Metrics & Alerting)

---

## Folder Structure

```
.
├── backend/
│   ├── src/
│   │   ├── app.js         # Express app setup
│   │   ├── config/        # DB and Redis configurations
│   │   ├── jobs/          # Job models, controllers, and services
│   │   ├── queues/        # BullMQ queue managers and producers
│   │   ├── workers/       # Worker processes for each job type
│   │   └── server.js      # Main entry point
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/    # Reusable React components
│   │   ├── pages/         # Dashboard, Login, and Job lists
│   │   ├── services/      # API integration
│   │   └── main.jsx       # React entry point
│   ├── Dockerfile
│   └── package.json
└── docker-compose.yml     # Complete infrastructure orchestration
```

---

## Getting Started

### Prerequisites
- Node.js (v20+)
- Docker & Docker Compose

### Docker Setup (Recommended)
The easiest way to run the entire stack (PostgreSQL, Redis, Backend, Frontend, Prometheus, Grafana) is via Docker.

```bash
# Clone the repository
git clone https://github.com/Hemanshu004/Job-Scheduler.git
cd Job-Scheduler

# Start the infrastructure
docker-compose up -d --build
```

- **Frontend Dashboard**: `http://localhost:5173`
- **Backend API**: `http://localhost:3000`
- **Grafana Metrics**: `http://localhost:3001`

### Local Setup
If you prefer running the Node.js apps natively:

1. **Start dependencies**
   ```bash
   docker-compose up -d postgres redis
   ```

2. **Backend Setup**
   ```bash
   cd backend
   npm install
   npm run migrate
   npm run seed
   npm run dev
   ```
   *In a separate terminal, start the worker:*
   ```bash
   cd backend
   npm run worker
   ```

3. **Frontend Setup**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

---

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create a new user account
- `POST /api/auth/login` - Authenticate and receive a JWT

### Jobs
- `POST /api/jobs` - Create a new job
  ```json
  {
    "type": "email",
    "payload": { "to": "user@example.com", "subject": "Welcome", "body": "Hello!" }
  }
  ```
- `GET /api/jobs` - List all jobs (supports filtering and pagination)
- `GET /api/jobs/:id` - Get job details and state history
- `POST /api/jobs/:id/cancel` - Cancel a pending job
- `POST /api/jobs/:id/retry` - Manually retry a failed/dead-letter job

### System
- `GET /health` - API Health check
- `GET /metrics` - Prometheus metrics

---

## Future Improvements
- Add support for cron-based recurring jobs.
- Implement WebSocket events for real-time frontend UI updates without polling.
- Add multi-tenant support for SaaS deployment.
- Introduce priority queues for urgent tasks.
