// Shows every activity event live: npm run kafka:watch
// It reads as its own consumer group, so the backend still gets every event as well.
import { ACTIVITY_TOPIC, createKafka, isKafkaConfigured } from "../src/lib/kafka.js";

if (!isKafkaConfigured) {
  console.log("Set KAFKA_BROKERS in backend/.env first.");
  process.exit(1);
}

const kafka = await createKafka();
const consumer = kafka.consumer({ kafkaJS: { groupId: `watch-${Date.now()}`, fromBeginning: false } });
await consumer.connect();
await consumer.subscribe({ topic: ACTIVITY_TOPIC });
await consumer.run({
  eachMessage: async ({ partition, message }) => {
    console.log(`partition ${partition} | offset ${message.offset} | key ${message.key} | ${message.value}`);
  },
});
console.log(`Watching "${ACTIVITY_TOPIC}". Run some code on the website. Press Ctrl + C to stop.`);

process.once("SIGINT", async () => {
  await consumer.disconnect();
  process.exit(0);
});
