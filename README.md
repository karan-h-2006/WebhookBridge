# WebhookBridge 🌉

![License](https://img.shields.io/badge/license-ISC-blue.svg)
![TypeScript](https://img.shields.io/badge/typescript-%5E6.0.3-blue)
![Express](https://img.shields.io/badge/express-%5E5.2.1-lightgrey)

**Webhook relay, verification & inspection service**

WebhookBridge is an open-source, self-hosted, production-ready gateway providing infrastructure similar to commercial offerings like Hookdeck, Svix, and Convoy. When integrating APIs like Stripe, GitHub, or Twilio, teams need to reliably receive webhooks, verify HMAC signatures, store payloads, retry failed deliveries, and maintain a full audit trail. WebhookBridge does all of this.

---

## ✨ Key Features

- **HMAC-SHA256 Signature Verification:** Securely verify incoming webhook payloads from various providers (Stripe, GitHub, Twilio, generic) via middleware.
- **Async Delivery & Retries:** Reliable asynchronous delivery of webhooks to your internal services via **BullMQ** with exponential backoff.
- **Full-Text Payload Search:** Instantly search through historical webhook payloads to debug and trace events using **Elasticsearch**.
- **Real-time SSE Delivery Stream:** Real-time feedback on delivery statuses via Server-Sent Events (SSE).
- **Redis Cache-Aside Endpoints:** Ultra-fast endpoint lookups bypassing the database to ensure maximum ingestion throughput.
- **Observability:** Built-in Prometheus metrics and deep health check endpoints.

## 🏗 Architecture

WebhookBridge is built with **Node.js, Express, and TypeScript**, utilizing:
- **PostgreSQL (Prisma ORM):** Durable storage of endpoint configs, events, delivery attempts, and dead-letters.
- **Redis & BullMQ:** Job queuing, real-time pub/sub streams, and cache-aside endpoint configurations.
- **Elasticsearch:** Indexing and full-text search capabilities over raw webhook payloads.

## 🚀 Getting Started

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) and Docker Compose

### Fully Functional Docker Container Setup
WebhookBridge is packaged as a **self-sustaining Docker application**. You do not need to install Node.js or run any manual commands to deploy it. 

1. **Clone the repository:**
   ```bash
   git clone https://github.com/karan-h-2006/WebhookBridge.git
   cd WebhookBridge
   ```

2. **Configure Environment:**
   Copy the example environment file and adjust if necessary.
   ```bash
   cp .env.example .env
   ```

3. **Start the Infrastructure:**
   Spin up the entire stack using Docker Compose. The `docker-compose.yml` file is configured to automatically build the application, wait for the databases to start, execute Prisma migrations, and then seamlessly launch both the API server and the background delivery worker.
   ```bash
   docker-compose up -d --build
   ```
   *(Wait a few seconds for the migrations to complete and the app to start)*

### Local Development Setup (Optional)
If you wish to develop on WebhookBridge locally without running the app in Docker:
1. Make sure Node.js (v18+) is installed.
2. Run `npm install`.
3. Spin up just the databases: `docker-compose up -d postgres redis elasticsearch`.
4. Migrate: `npm run prisma:deploy`.
5. Start the servers manually: `npm run dev` and `npm run dev:worker` (in separate terminals).

## 🧪 Testing the Project

### 1. Create an Endpoint
First, register a destination where WebhookBridge should forward the webhooks. Note the `/admin` prefix.
```bash
curl -X POST http://localhost:3000/admin/endpoints \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Local Test Endpoint",
    "path": "/test-hook",
    "provider": "generic",
    "secret": "my-secret-key",
    "targetUrl": "http://localhost:8080/my-internal-service"
  }'
```
*(Take note of the returned `id`)*

### 2. Subscribe to the SSE Stream (Real-Time Updates)
Open a new terminal to watch delivery statuses in real-time as they happen:
```bash
curl -N http://localhost:3000/admin/events/stream
```

### 3. Ingest a Webhook
Send a payload to the ingestion URL. WebhookBridge will verify, queue, and attempt to deliver it to `targetUrl`.
```bash
curl -X POST http://localhost:3000/webhooks/<INSERT_ENDPOINT_ID_HERE> \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello WebhookBridge!"}'
```

Watch your SSE terminal. You will see a real-time event when the delivery succeeds or fails!

## 📜 License
This project is licensed under the ISC License.
