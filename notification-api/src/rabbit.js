const amqp = require("amqplib");

let connection = null;
let channel = null;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function connectRabbit({ host, port, user, pass, queue }) {
  const url = `amqp://${user}:${pass}@${host}:${port}`;

  let retries = 10;
  while (retries > 0) {
    try {
      connection = await amqp.connect(url);
      channel = await connection.createChannel();
      await channel.assertQueue(queue, { durable: true });

      console.log(`[API] Connected to RabbitMQ @ ${host}:${port}, queue=${queue}`);
      return { connection, channel };
    } catch (err) {
      retries--;
      console.log(`[API] RabbitMQ not ready yet... retries left: ${retries}`);
      await sleep(2000);
    }
  }

  throw new Error("RabbitMQ connection failed after retries");
}

async function publishToQueue(queue, messageObj) {
  if (!channel) throw new Error("RabbitMQ channel not initialized");
  const payloadBuffer = Buffer.from(JSON.stringify(messageObj));

  return channel.sendToQueue(queue, payloadBuffer, { persistent: true });
}

async function closeRabbitGracefully() {
  try {
    if (channel) await channel.close();
    if (connection) await connection.close();
  } catch (err) {
    console.error("[API] Error during RabbitMQ shutdown:", err.message);
  }
}

module.exports = { connectRabbit, publishToQueue, closeRabbitGracefully };
