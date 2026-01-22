require("dotenv").config();
const { connectRabbit, closeRabbitGracefully } = require("./rabbit");

const QUEUE = process.env.RABBITMQ_QUEUE || "notification_queue";

let isShuttingDown = false;
let channelRef = null;

async function startWorker() {
  const { channel } = await connectRabbit({
    host: process.env.RABBITMQ_HOST,
    port: process.env.RABBITMQ_PORT,
    user: process.env.RABBITMQ_USER,
    pass: process.env.RABBITMQ_PASS,
    queue: QUEUE
  });

  channelRef = channel;

  console.log(`[WORKER] Waiting for messages on queue=${QUEUE}...`);

  channel.consume(
    QUEUE,
    async (msg) => {
      if (!msg) return;

      try {
        const raw = msg.content.toString();
        const parsed = JSON.parse(raw);

        const { transaction_id, payload, timestamp } = parsed;

        console.log(
          `[WORKER] Processing tx=${transaction_id} user=${payload.user_id} type=${payload.type} message="${payload.message}" ts=${timestamp}`
        );

        // ✅ simulate some processing delay
        await new Promise((r) => setTimeout(r, 250));

        channel.ack(msg);
        console.log(`[WORKER] ACK tx=${transaction_id}`);
      } catch (err) {
        console.error("[WORKER] Processing failed:", err.message);
        // ✅ no ack => message will be re-delivered
      }
    },
    { noAck: false }
  );
}

async function shutdown() {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log("\n[WORKER] Shutdown signal received...");

  try {
    // Stop receiving new messages
    if (channelRef) {
      console.log("[WORKER] Cancelling consumer...");
      // We do not have a consumerTag easily unless stored, so we just close gracefully.
    }

    await closeRabbitGracefully();
    console.log("[WORKER] Shutdown complete.");
    process.exit(0);
  } catch (err) {
    console.error("[WORKER] Shutdown error:", err.message);
    process.exit(1);
  }

  setTimeout(() => process.exit(1), 10000);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startWorker().catch((e) => {
  console.error("[WORKER] Startup error:", e);
  process.exit(1);
});
