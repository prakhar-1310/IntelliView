import { saveActivity } from "./activity.js";
import { ACTIVITY_TOPIC, createKafka, isKafkaConfigured, keepTrying, waitForTopic } from "./kafka.js";

// Kafka remembers per group how far it has read. All servers with this ID share the work.
const GROUP_ID = `${ACTIVITY_TOPIC}-stats`;

const isBroken = (error) => ["SyntaxError", "ValidationError", "CastError", "TypeError"].includes(error.name);

async function handleMessage({ partition, message }) {
  try {
    await saveActivity(JSON.parse(message.value.toString()));
  } catch (error) {
    // Any other error, such as a database that is down, makes Kafka deliver the message again.
    // A broken message would fail forever and block everything behind it, so skip it.
    if (!isBroken(error)) throw error;
    console.error(`Skipped a broken event (partition ${partition}, offset ${message.offset}):`, error.message);
  }
}

/** Reads the activity events and saves them. Runs inside the backend, but does not depend on it. */
export function startActivityConsumer() {
  if (!isKafkaConfigured) return;

  keepTrying("consumer", async () => {
    await waitForTopic();
    const kafka = await createKafka();
    const consumer = kafka.consumer({
      // without a saved position, begin with the oldest event instead of missing some
      kafkaJS: { groupId: GROUP_ID, fromBeginning: true },
    });
    await consumer.connect();
    await consumer.subscribe({ topic: ACTIVITY_TOPIC });
    await consumer.run({ eachMessage: handleMessage });
    return () => consumer.disconnect();
  });
}
