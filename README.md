# 📩 Async Notification Service (RabbitMQ + Worker)

A scalable backend notification system built using an **event-driven architecture**.  
This project demonstrates how to accept notification requests via an API and process them asynchronously using **RabbitMQ** and a separate **Worker service**, ensuring the main API remains fast and non-blocking even under high traffic.

---

## ✅ Key Features

- `POST /notifications/send` endpoint for sending notifications
- Returns **202 Accepted** + `transaction_id` (UUID)
- Publishes notification events to a **durable RabbitMQ queue**
- Worker consumes messages asynchronously and simulates sending notifications via logs
- Worker **ACKs messages only after successful processing**
- **Docker Compose** orchestration for API + Worker + RabbitMQ
- Healthchecks for services
- RabbitMQ queue persistence using Docker volumes
- Integration testing support (Linux + Windows)

---

## 🏗️ Architecture (Event-Driven Flow)

**Client → Notification API → RabbitMQ Queue → Worker**

1. Client sends request to API endpoint
2. API validates request + generates a `transaction_id`
3. API publishes message to `notification_queue` in RabbitMQ
4. Worker consumes message from queue
5. Worker logs the processing (simulated sending)
6. Worker ACKs the message after processing

---

## 📌 Tech Stack

- Node.js + Express (API service)
- Node.js (Worker service)
- RabbitMQ (Message broker)
- Docker + Docker Compose

---

## 📂 Project Structure

```
.
├── notification-api/
│   ├── Dockerfile
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── server.js
│       └── rabbit.js
├── notification-worker/
│   ├── Dockerfile
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── worker.js
│       └── rabbit.js
├── tests/
│   ├── run_integration_tests.sh
│   └── run_integration_tests.ps1
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## ⚙️ Setup & Run (Docker Compose)

### ✅ Start all services

From the root directory:

```bash
docker compose up --build -d
```

**Check containers**

```bash
docker compose ps
```

---

### 🌐 RabbitMQ Management UI

RabbitMQ UI is available at:  
**http://localhost:15672**

- Username: `guest`
- Password: `guest`

---

## 🚀 API Documentation

### ✅ Endpoint: `POST /notifications/send`

**Request Body**
```json
{
  "user_id": "string",
  "message": "string",
  "type": "email" | "sms" | "push"
}
```

**Validation Rules**
- `user_id` must be a non-empty string
- `message` must be a non-empty string
- `type` must be one of: `email`, `sms`, `push`

**Success Response (`202 Accepted`)**
```json
{
  "transaction_id": "uuid-v4"
}
```

**Invalid Request Response (`400 Bad Request`)**
```json
{
  "error": "Invalid input: <reason>"
}
```

---

### 🧪 Example API Call (curl)

**Windows CMD**
```cmd
curl -X POST http://localhost:8080/notifications/send ^
  -H "Content-Type: application/json" ^
  -d "{\"user_id\":\"u1\",\"message\":\"Hello!\",\"type\":\"email\"}"
```

**Linux / Mac**
```bash
curl -X POST http://localhost:8080/notifications/send \
  -H "Content-Type: application/json" \
  -d '{"user_id":"u1","message":"Hello!","type":"email"}'
```

---

## 📜 Logs

**API logs**
```bash
docker compose logs -f notification-api
```

**Worker logs**
```bash
docker compose logs -f notification-worker
```

You will see output like:
```
[WORKER] Processing tx=... user=... type=... message="..."
[WORKER] ACK tx=...
```

---

## ✅ Integration Tests

**Linux / Mac**
```bash
chmod +x tests/run_integration_tests.sh
./tests/run_integration_tests.sh
```

**Windows (PowerShell)**
```cmd
powershell -ExecutionPolicy Bypass -File tests/run_integration_tests.ps1
```

**Test passes if:**
- API returns `transaction_id`
- Worker processes and logs the same transaction ID

---

## 🛑 Stop Services

```bash
docker compose down
```

To stop and remove volumes (RabbitMQ data reset):

```bash
docker compose down -v
```

---

## 🔐 Environment Variables

See `.env.example` and service-specific env files:

**Root .env.example**
```env
API_PORT=8080
RABBITMQ_DEFAULT_USER=guest
RABBITMQ_DEFAULT_PASS=guest
```

**notification-api/.env.example**
```env
PORT=8080
RABBITMQ_HOST=rabbitmq
RABBITMQ_PORT=5672
RABBITMQ_USER=guest
RABBITMQ_PASS=guest
RABBITMQ_QUEUE=notification_queue
```

**notification-worker/.env.example**
```env
RABBITMQ_HOST=rabbitmq
RABBITMQ_PORT=5672
RABBITMQ_USER=guest
RABBITMQ_PASS=guest
RABBITMQ_QUEUE=notification_queue
```

---

## ✅ Notes on Reliability

- Queue is declared as **durable**
- Messages are published as **persistent**
- Worker uses **manual ACK** to ensure no message loss
- Both services support **graceful shutdown**
- RabbitMQ queue state persists using **Docker volumes**

---