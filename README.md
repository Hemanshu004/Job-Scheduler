# Distributed Job Scheduling & Real-Time Monitoring Platform

A production-grade backend system with a minimal admin UI for scheduling, executing, and monitoring background jobs with full observability.

![Architecture](https://img.shields.io/badge/Architecture-Microservices-blue)
![Node.js](https://img.shields.io/badge/Node.js-20-green)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)
![Docker](https://img.shields.io/badge/Docker-Compose-blue)

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT LAYER                                    │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                    React Admin Dashboard                             │   │
│  │    Login/Signup │ Dashboard │ Jobs List │ Job Details │ Create Job  │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              API LAYER                                       │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                    Express.js + TypeScript                          │   │
│  │    /auth/* │ /jobs/* │ /metrics (Prometheus)                        │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                    ┌─────────────────┼─────────────────┐
                    ▼                 ▼                 ▼
          ┌─────────────────┐ ┌─────────────┐ ┌─────────────────┐
          │   PostgreSQL    │ │    Redis    │ │   BullMQ        │
          │   (Job State)   │ │   (Queue)   │ │   (Job Queue)   │
          └─────────────────┘ └─────────────┘ └─────────────────┘
                    ▲                                   │
                    │                                   ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           WORKER LAYER                                       │
│  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐                   │
│  │ Email Worker  │  │Webhook Worker │  │ Report Worker │                   │
│  │  (Nodemailer) │  │   (Axios)     │  │ (Heavy Comp)  │                   │
│  └───────────────┘  └───────────────┘  └───────────────┘                   │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                        OBSERVABILITY LAYER                                   │
│  ┌─────────────────────────┐  ┌─────────────────────────┐                  │
│  │      Prometheus         │  │        Grafana          │                  │
│  │   (Metrics Scraping)    │  │     (Dashboards)        │                  │
│  └─────────────────────────┘  └─────────────────────────┘                  │
└─────────────────────────────────────────────────────────────────────────────┘
```

## ⚡ Features

### Core Functionality
- **JWT Authentication** - Secure signup/login with bcrypt password hashing
- **3 Job Types** - Email, Webhook, and Report generation
- **Job Lifecycle** - Full state machine with status tracking
- **Retry Logic** - Exponential backoff with configurable max attempts
- **Dead Letter Queue** - Automatic DLQ for permanently failed jobs
- **Job Scheduling** - Immediate or delayed job execution

### Observability
- **Prometheus Metrics** - Jobs created, completed, failed, retries, duration
- **Grafana Dashboards** - Pre-configured with 9 panels
- **State History** - Complete audit trail of job transitions

### Admin Dashboard
- **Dashboard** - Real-time stats and charts
- **Jobs Management** - List, filter, view details
- **Job Actions** - Retry failed jobs, cancel pending
- **Job Creation** - Dynamic forms for each job type

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 20+ (for local development)

### Start with Docker Compose

```bash
# Clone and enter directory
cd "work distributed"

# Start all services
docker-compose up -d

# Wait for services to be ready (about 30 seconds)
docker-compose ps

# Run database migrations
docker-compose exec api npm run migrate

# Seed demo data (optional)
docker-compose exec api npm run seed
```

### Access Points

| Service | URL | Description |
|---------|-----|-------------|
| **Frontend** | http://localhost | Admin Dashboard |
| **API** | http://localhost:3000 | REST API |
| **Grafana** | http://localhost:3002 | Metrics Dashboards |
| **Prometheus** | http://localhost:9090 | Metrics Server |

### Demo Credentials
```
Email: demo@example.com
Password: demo123
```

## 📁 Project Structure

```
work distributed/
├── backend/
│   ├── src/
│   │   ├── auth/            # Authentication (service, controller, routes)
│   │   ├── config/          # Database, Redis, app configuration
│   │   ├── jobs/            # Job model, service, controller, routes
│   │   ├── metrics/         # Prometheus metrics service
│   │   ├── middlewares/     # Auth, error handling
│   │   ├── migrations/      # SQL migrations
│   │   ├── queues/          # BullMQ queue manager, producer
│   │   ├── scripts/         # Migration runner, seed script
│   │   ├── workers/         # Email, Webhook, Report workers
│   │   ├── app.ts           # Express app setup
│   │   └── server.ts        # Server entry point
│   ├── Dockerfile           # API container
│   └── Dockerfile.worker    # Worker container
├── frontend/
│   ├── src/
│   │   ├── components/      # Layout component
│   │   ├── context/         # Auth context
│   │   ├── pages/           # All page components
│   │   └── services/        # API service
│   ├── Dockerfile           # Frontend container
│   └── nginx.conf           # Nginx configuration
├── prometheus/
│   └── prometheus.yml       # Prometheus scrape config
├── grafana/
│   ├── provisioning/        # Auto-provisioning config
│   └── dashboards/          # Dashboard JSON
├── docker-compose.yml       # Container orchestration
└── README.md
```

## 🔌 API Endpoints

### Authentication
```
POST /auth/signup    - Create account
POST /auth/login     - Get JWT token
GET  /auth/me        - Get current user (protected)
```

### Jobs (All Protected)
```
POST   /jobs              - Create job
GET    /jobs              - List jobs (with filters)
GET    /jobs/stats        - Get job statistics
GET    /jobs/timeline     - Get jobs over time
GET    /jobs/:id          - Get job details + history
POST   /jobs/:id/retry    - Retry failed job
POST   /jobs/:id/cancel   - Cancel pending job
```

### Metrics
```
GET /metrics    - Prometheus format metrics
```

## 📊 Job State Machine

```
CREATED ──► QUEUED ──► RUNNING ──► COMPLETED
                │           │
                │           ▼
                │        FAILED ──► RETRYING ──► (back to QUEUED)
                │           │
                │           ▼
                │      DEAD_LETTER
                │
                ▼
           CANCELLED
```

## 📈 Prometheus Metrics

| Metric | Type | Labels | Description |
|--------|------|--------|-------------|
| `jobs_created_total` | Counter | job_type | Total jobs created |
| `jobs_completed_total` | Counter | job_type | Successfully completed |
| `jobs_failed_total` | Counter | job_type | Permanently failed |
| `job_retry_total` | Counter | job_type | Retry attempts |
| `job_execution_duration_seconds` | Histogram | job_type, status | Job duration |
| `jobs_active` | Gauge | job_type | Currently running |

## 🎨 Grafana Dashboards

Pre-configured panels:
1. **Jobs Over Time** - Line chart of job throughput
2. **Status Distribution** - Pie chart of job statuses
3. **Retry Rate** - Line chart of retry percentage
4. **Execution Latency** - p50 and p95 latency
5. **Failed Jobs Table** - Breakdown by type
6. **Stats Cards** - Total, completed, failed, retries

## 🔧 Design Decisions

| Decision | Rationale |
|----------|-----------|
| **BullMQ** | Superior TypeScript support, better performance than Bull, native delayed jobs |
| **Separate Worker Process** | Horizontal scaling, process isolation, independent deployments |
| **PostgreSQL for Job State** | ACID compliance, complex queries, reliable persistence |
| **Redis for Queues** | In-memory speed, BullMQ native support |
| **State History Table** | Complete audit trail, debugging, compliance |
| **Exponential Backoff** | Prevents thundering herd, respects external rate limits |
| **Idempotency Keys** | Prevents duplicate job creation |
| **Prometheus + Grafana** | Industry standard, extensible, production-ready |

## 🧪 Local Development

```bash
# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install

# Start infrastructure only
docker-compose up -d postgres redis

# Create .env from example
cp backend/.env.example backend/.env

# Run migrations
cd backend && npm run migrate

# Start API in dev mode
npm run dev

# Start worker (separate terminal)
npm run worker

# Start frontend (separate terminal)
cd ../frontend && npm run dev
```

## 🐛 Troubleshooting

### Services won't start
```bash
# Check logs
docker-compose logs api
docker-compose logs worker

# Restart services
docker-compose restart
```

### Database connection issues
```bash
# Ensure postgres is healthy
docker-compose ps postgres

# Check postgres logs
docker-compose logs postgres
```

### Jobs not processing
```bash
# Check worker is running
docker-compose ps worker

# Check Redis connection
docker-compose exec redis redis-cli ping
```

## 📝 License

MIT
