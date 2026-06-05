# WebhookBridge

Production-ready webhook relay: HMAC verification, durable storage, async delivery with retries, dead-letter queue, payload search, and Prometheus metrics.

## Stack

- Node.js + TypeScript (strict)
- Express.js
- PostgreSQL 15 + Prisma
- Redis 7 + BullMQ
- Elasticsearch 8
- Winston, prom-client

## Quick start (local)

### 1. Infrastructure

```bash
docker compose up -d
```

Starts Postgres, Redis, and Elasticsearch.

### 2. Environment

```bash
cp .env.example .env
```

### 3. Database

```bash
npm install
npx prisma migrate dev
```

### 4. Run API and worker

Terminal 1:

```bash
npm run dev
```

Terminal 2:

```bash
npm run dev:worker
```

## Docker (full stack)

```bash
docker compose --profile full up -d --build
docker compose --profile full run --rm migrate
```

API: `http://localhost:3000`

## API overview

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Deep health (Postgres, Redis, Elasticsearch) |
| GET | `/metrics` | Prometheus metrics |
| CRUD | `/admin/endpoints` | Manage webhook endpoints |
| POST | `/webhooks/:endpointId` | Receive webhook (raw body, HMAC verified) |
| GET | `/admin/events` | Search events (Elasticsearch) |
| GET | `/admin/events/:id` | Event detail + delivery attempts |
| POST | `/admin/events/:id/replay` | Re-queue delivery |

## Create an endpoint

```bash
curl -X POST http://localhost:3000/admin/endpoints \
  -H "Content-Type: application/json" \
  -d '{
    "name": "GitHub",
    "path": "/github",
    "provider": "github",
    "secret": "your-webhook-secret",
    "targetUrl": "http://host.docker.internal:4000/hooks"
  }'
```

Use the returned `id` as `:endpointId` in `POST /webhooks/:endpointId`.

## Architecture

Strict 4-layer separation:

- **Routes** — paths and middleware only
- **Controllers** — HTTP parsing and responses
- **Services** — business logic
- **Repositories** — database and search queries

Webhooks are stored and acknowledged immediately; BullMQ workers forward to target URLs with 5 exponential retries, then dead-letter storage.

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | API with hot reload |
| `npm run dev:worker` | Delivery worker with hot reload |
| `npm run build` | Prisma generate + TypeScript compile |
| `npm start` | Production API |
| `npm run start:worker` | Production worker |
| `npm run prisma:migrate` | Run migrations (dev) |
