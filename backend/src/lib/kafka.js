import { ENV } from "./env.js";

const PARTITIONS = 3; // up to this many consumers of one group can share the work
const DELIVERY_TIMEOUT_MS = 5000;
const RETRY_MS = 30_000;

export const isKafkaConfigured = Boolean(ENV.KAFKA_BROKERS);

// one list of events for the live site, and one for our own computers
export const ACTIVITY_TOPIC = ENV.IS_PRODUCTION ? "activity" : "activity-dev";

/** The connection settings. Loaded only when needed: without Kafka, the backend never touches the package. */
export async function createKafka() {
  const { default: confluent } = await import("@confluentinc/kafka-javascript");
  const { Kafka, logLevel } = confluent.KafkaJS;

  const login = ENV.KAFKA_USERNAME && {
    ssl: true,
    sasl: {
      mechanism: ENV.KAFKA_SASL_MECHANISM || "scram-sha-256",
      username: ENV.KAFKA_USERNAME,
      password: ENV.KAFKA_PASSWORD,
    },
  };
  return new Kafka({
    kafkaJS: {
      clientId: "intelliview",
      brokers: ENV.KAFKA_BROKERS.split(",").map((broker) => broker.trim()),
      logLevel: logLevel.NOTHING, // our own code reports what goes wrong, once
      ...login,
    },
  });
}

async function createTopic() {
  const kafka = await createKafka();
  const admin = kafka.admin();
  await admin.connect();
  try {
    // does nothing if the topic exists
    await admin.createTopics({ topics: [{ topic: ACTIVITY_TOPIC, numPartitions: PARTITIONS }] });
  } catch (creationError) {
    // some providers only allow it on their website, which is fine if it was done there
    await admin.fetchTopicMetadata({ topics: [ACTIVITY_TOPIC] }).catch(() => {
      const reason = creationError.errors?.[0]?.message ?? creationError.message;
      throw new Error(`${reason}. Check KAFKA_BROKERS, the login, and that the topic "${ACTIVITY_TOPIC}" exists`);
    });
  } finally {
    await admin.disconnect();
  }
}

let topicReady = null;

/**
 * Makes sure that the topic exists. Producer and consumer both wait for it, because connecting to a wrong address
 * would otherwise go on forever without any message.
 */
export function waitForTopic() {
  topicReady ??= createTopic().catch((error) => {
    topicReady = null; // so that the next try asks again
    throw error;
  });
  return topicReady;
}

const closers = [];

/** Runs `connect` until it works, without making anyone wait. It returns a function that closes the connection. */
export function keepTrying(name, connect) {
  let timer;
  let isStopped = false;

  const attempt = async () => {
    try {
      const close = await connect();
      if (isStopped) return close();
      closers.push(close);
      console.log(`Kafka ${name} connected`);
    } catch (error) {
      console.error(`Kafka ${name} could not connect, next try in ${RETRY_MS / 1000}s:`, error.message);
      if (!isStopped) timer = setTimeout(attempt, RETRY_MS);
    }
  };
  attempt();
  closers.push(() => {
    isStopped = true;
    clearTimeout(timer);
  });
}

/** Sends what is still waiting and leaves the consumer group, so that a new server can take over at once. */
export const disconnectKafka = () => Promise.allSettled(closers.map((close) => close()));

let producer = null; // only set while connected

export function startProducer() {
  if (!isKafkaConfigured) return;

  keepTrying("producer", async () => {
    await waitForTopic();
    const kafka = await createKafka();
    const connected = kafka.producer({ "message.timeout.ms": DELIVERY_TIMEOUT_MS });
    await connected.connect();
    producer = connected;
    return () => {
      producer = null;
      return connected.disconnect();
    };
  });
}

/**
 * Adds an event to a topic. Events with the same key stay in order, because they go to the same partition.
 * Throws if Kafka did not confirm it.
 */
export async function sendEvent(topic, key, event) {
  if (!producer) throw new Error("Kafka is not connected");
  await producer.send({ topic, messages: [{ key, value: JSON.stringify(event) }] });
}
