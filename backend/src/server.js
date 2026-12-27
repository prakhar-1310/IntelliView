import { ENV } from "./lib/env.js";
import path from "path";
import { createRequire } from "module";
import express from "express";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";
import { serve } from "inngest/express";

import { startActivityConsumer } from "./lib/activityConsumer.js";
import { connectDB } from "./lib/db.js";
import { inngest, functions } from "./lib/inngest.js";
import { disconnectKafka, startProducer } from "./lib/kafka.js";
import { startSessionCleanup } from "./lib/sessionCleanup.js";
import { errorHandler } from "./middleware/errorHandler.js";
import activityRoutes from "./routes/activityRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import codefolioRoutes from "./routes/codefolioRoutes.js";
import executeRoutes from "./routes/executeRoutes.js";
import grokRoutes from "./routes/grokRoutes.js";
import interviewRoutes from "./routes/interviewRoutes.js";
import problemRoutes from "./routes/problemRoutes.js";
import sessionRoutes from "./routes/sessionRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import youtubeRoutes from "./routes/youtubeRoutes.js";

const app = express();

const allowedOrigins = (ENV.CLIENT_URL || "")
  .split(",")
  .map((url) => url.trim().replace(/\/+$/, ""))
  .filter(Boolean);
const isLocalOrigin = (origin) => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

app.use(
  cors({
    origin: (origin, callback) => {
      // requests with no origin (curl, server to server) are not subject to CORS
      const allowed =
        !origin || allowedOrigins.includes(origin) || (!ENV.IS_PRODUCTION && isLocalOrigin(origin));
      callback(null, allowed);
    },
    credentials: true,
  })
);

// Mock interview evaluation carries camera frames, which exceed the default 100kb limit.
app.use("/api/grok/interview/evaluate", express.json({ limit: "2mb" }));
app.use(express.json());

// Inngest only needs these methods. Its older versions answered any other method with all
// environment variables (CVE-2026-42047), so refuse the rest before they reach it.
app.use("/api/inngest", (req, res, next) => {
  if (["GET", "POST", "PUT"].includes(req.method)) return next();
  res.set("Allow", "GET, POST, PUT").status(405).json({ message: "Method not allowed" });
});
app.use("/api/inngest", serve({ client: inngest, functions }));

app.use(clerkMiddleware());
app.use("/api/activity", activityRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/codefolio", codefolioRoutes);
app.use("/api/execute", executeRoutes);
app.use("/api/grok", grokRoutes);
app.use("/api/interview", interviewRoutes);
app.use("/api/problems", problemRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/users", userRoutes);
app.use("/api/youtube", youtubeRoutes);

// Unknown API paths get a JSON 404 instead of a web page
app.use("/api", (req, res) => {
  res.status(404).json({ message: "Not found" });
});
app.use("/api", errorHandler);

// In production this server also runs the Next.js frontend, so one service hosts everything
const serveFrontend = async () => {
  const frontendDir = path.join(import.meta.dirname, "../../frontend");
  const requireFromFrontend = createRequire(path.join(frontendDir, "package.json"));
  const next = requireFromFrontend("next");

  const nextApp = next({ dev: false, dir: frontendDir });
  await nextApp.prepare();
  const handlePage = nextApp.getRequestHandler();
  app.use((req, res) => handlePage(req, res));
};

// The host sends SIGTERM before it replaces this server, and kills it soon after
process.once("SIGTERM", async () => {
  await Promise.race([disconnectKafka(), new Promise((resolve) => setTimeout(resolve, 8000))]);
  process.exit(0);
});

try {
  await connectDB();
  if (ENV.IS_PRODUCTION) await serveFrontend();
  startSessionCleanup();
  startProducer();
  startActivityConsumer();
  app.listen(ENV.PORT, () => console.log(`Server is running on port ${ENV.PORT}`));
} catch (error) {
  console.error("Error starting the server:", error);
  process.exit(1); // let the host notice and restart, instead of hanging without a port
}
