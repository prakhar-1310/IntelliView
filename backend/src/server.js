import express from "express";
import dotenv from "dotenv";
dotenv.config();
import path from "path";
import { createRequire } from "module";
import cors from "cors";
import { clerkMiddleware } from '@clerk/express'
import {serve} from "inngest/express"

import { connectDB } from "./lib/db.js";
import { startSessionCleanup } from "./lib/sessionCleanup.js";
import {inngest,functions} from "./lib/inngest.js"
import {ENV} from "./lib/env.js";
import chatRoutes from "./routes/chatRoutes.js"
import sessionRoutes from "./routes/sessionRoutes.js";
import problemRoutes from "./routes/problemRoutes.js";
import youtubeRoutes from "./routes/youtubeRoutes.js";
import grokRoutes from "../routes/grok.js";
import codefolioRoutes from "./routes/codefolioRoutes.js";
import interviewRoutes from "./routes/interviewRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import executeRoutes from "../routes/executeRoutes.js";

const app = express();
const __dirname = path.resolve();

// middlewares
const allowedOrigins = (ENV.CLIENT_URL || "")
    .split(",")
    .map((url) => url.trim().replace(/\/+$/, ""))
    .filter(Boolean);
const isLocalOrigin = (origin) => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

app.use(cors({
    origin: function (origin, callback) {
        // requests with no origin (curl, server to server) are not subject to CORS
        const allowed = !origin
            || allowedOrigins.includes(origin)
            || (ENV.NODE_ENV !== "production" && isLocalOrigin(origin));
        callback(null, allowed);
    },
    credentials: true
}));
// credentials: true means server allows a browser to include cookies on request
// CORS middleware is used to control who can access your backend APIs from a different origin (different domain, port, or protocol).
// Mock interview evaluation carries camera frames, which exceed the default 100kb limit.
app.use("/api/grok/interview/evaluate", express.json({ limit: "2mb" }));
app.use(express.json()); // express.json() is a built-in middleware in Express.js used to parse incoming HTTP request bodies that contain JSON data.
// Inngest only needs these methods. Its older versions answered any other method with all
// environment variables (CVE-2026-42047), so refuse the rest before they reach it.
app.use("/api/inngest", (req,res,next)=>{
    if(["GET","POST","PUT"].includes(req.method)) return next();
    res.set("Allow", "GET, POST, PUT").status(405).json({ message: "Method not allowed" });
});
app.use("/api/inngest", serve({client:inngest, functions}))
app.use(clerkMiddleware()); // this will adds auth field to request object: req.auth()
app.use("/api/chat", chatRoutes); // For any request starting with /api/chat, hand it over to chatRoutes.
app.use("/api/sessions", sessionRoutes);
app.use("/api/users", userRoutes);
app.use("/api/problems", problemRoutes);
app.use("/api/youtube", youtubeRoutes);
app.use("/api/grok", grokRoutes);
app.use("/api/codefolio", codefolioRoutes);
app.use("/api/interview", interviewRoutes);
app.use("/api/execute", executeRoutes);

app.get("/msg", (req,res)=>{
    res.status(200).json({
        msg: "success from API123",
        msg2 : "API"
    })
})

// Unknown API paths get a JSON 404 instead of a web page
app.use("/api", (req,res)=>{
    res.status(404).json({ message: "Not found" });
});

// In production this server also runs the Next.js frontend, so one service hosts everything
const serveFrontend = async () =>{
    const frontendDir = path.join(__dirname, "../frontend");
    const requireFromFrontend = createRequire(path.join(frontendDir, "package.json"));
    const next = requireFromFrontend("next");

    const nextApp = next({ dev: false, dir: frontendDir });
    await nextApp.prepare();
    const handlePage = nextApp.getRequestHandler();
    app.use((req,res)=> handlePage(req,res));
};

const startServer = async () =>{
    try{
        await connectDB();
        if(ENV.NODE_ENV === "production") await serveFrontend();
        startSessionCleanup();
        app.listen(ENV.PORT, ()=>{
            console.log(`Server is running on port ${ENV.PORT}`);
        });
    }
    catch(error){
        console.error("error starting the server", error);
        process.exit(1); // let the host notice and restart, instead of hanging without a port
    }
}

startServer();