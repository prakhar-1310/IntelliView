import dotenv from "dotenv";

dotenv.config({ quiet: true });

const { env } = process;

// Every setting our own code reads. Clerk and Inngest read their CLERK_* and INNGEST_* keys themselves.
export const ENV = {
  PORT: env.PORT,
  IS_PRODUCTION: env.NODE_ENV === "production",
  DB_URL: env.DB_URL,
  CLIENT_URL: env.CLIENT_URL,
  COMPILER_URL: env.COMPILER_URL,
  COMPILER_API_KEY: env.COMPILER_API_KEY,
  STREAM_API_KEY: env.STREAM_API_KEY,
  STREAM_API_SECRET: env.STREAM_API_SECRET,
  GROK_API_KEY: env.GROK_API_KEY,
  GEMINI_API_KEY: env.GEMINI_API_KEY,
  YOUTUBE_API_KEY: env.YOUTUBE_API_KEY,
  ADMIN_EMAILS: env.ADMIN_EMAILS,
  RESEND_API_KEY: env.RESEND_API_KEY,
  EMAIL_FROM: env.EMAIL_FROM,
  APP_URL: env.APP_URL,
  KAFKA_BROKERS: env.KAFKA_BROKERS,
  KAFKA_USERNAME: env.KAFKA_USERNAME,
  KAFKA_PASSWORD: env.KAFKA_PASSWORD,
  KAFKA_SASL_MECHANISM: env.KAFKA_SASL_MECHANISM,
};
