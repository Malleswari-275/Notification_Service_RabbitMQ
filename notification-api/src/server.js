require("dotenv").config();
const express = require("express");
const { v4: uuidv4 } = require("uuid");
const { connectRabbit, publishToQueue, closeRabbitGracefully } = require("./rabbit");

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 8080;
const QUEUE = process.env.RABBITMQ_QUEUE || "notification_queue";

function validatePayload(body) {
  const { user_id, message, type } = body;

  if (typeof user_id !== "string" || user_id.trim().length === 0) {
    return "Invalid input: user_id must be a non-empty string";
  }
  if (typeof message !== "string" || message.trim().length === 0) {
    return "Invalid input: message must be a non-empty string";
  }
  const allowed = ["email", "sms", "push"];
  if (!allowed.includes(type)) {
    return `Invalid input: type must be one of ${allowed.join(", ")}`;
  }
  return null;
}

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.post("/notifications/send", async (req, res) => {
  console.log("[API] Request received:", req.body);

  const err = validatePayload(req.body);
  if (err) {
    console.log("[API] Validation failed:", err);
    return res.status(400).json({ error: err });
  }

  const transaction_id = uuidv4();

  const messageToPublish = {
    transaction_id,
    payload: req.body,
    timestamp: new Date().toISOString()
  };

  try {
    await publishToQueue(QUEUE, messageToPublish);
    console.log(`[API] Published message tx=${transaction_id} to queue=${QUEUE}`);

    return res.status(202).json({ transaction_id });
  } catch (e) {
    console.error("[API] Failed to publish message:", e.message);
    return res.status(500).json({ error: "Failed to enqueue notification" });
  }
});

let server;
async function start() {
  await connectRabbit({
    host: process.env.RABBITMQ_HOST,
    port: process.env.RABBITMQ_PORT,
    user: process.env.RABBITMQ_USER,
    pass: process.env.RABBITMQ_PASS,
    queue: QUEUE
  });

  server = app.listen(PORT, () => {
    console.log(`[API] Running on port ${PORT}`);
  });
}

function shutdown() {
  console.log("\n[API] Shutdown signal received...");
  server?.close(async () => {
    console.log("[API] HTTP server closed.");
    await closeRabbitGracefully();
    process.exit(0);
  });

  setTimeout(() => {
    console.error("[API] Force shutdown (timeout).");
    process.exit(1);
  }, 10000);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

start().catch((e) => {
  console.error("[API] Startup error:", e);
  process.exit(1);
});
