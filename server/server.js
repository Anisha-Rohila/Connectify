import "dotenv/config";
import express from "express";
import cors from "cors";
import http from "http";
import { connnectDB } from "./lib/db.js";
import userRouter from "./routes/userRoutes.js";
import messageRouter from "./routes/messageRoutes.js";
import { initSocket, io, getOnlineUserIds } from "./lib/socket.js";

if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is not set. Copy server/.env.example to server/.env and set a long random value.");
    process.exit(1);
}

// Allowed browser origins. CLIENT_URL can hold several comma separated origins.
// In development (no CLIENT_URL) every origin is allowed so localhost ports "just work".
const clientOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
const corsOrigin = clientOrigins.length > 0 ? clientOrigins : true;

// Create Express app and HTTP server
const app = express();
const server = http.createServer(app);

// Initialize socket.io server (JWT-authenticated, see lib/socket.js)
initSocket(server, corsOrigin);

// Middleware setup
app.use(express.json({ limit: "10mb" })); // images are sent as base64 (max 5 MB decoded)
app.use(cors({ origin: corsOrigin, credentials: true }));

// Route setup
app.use("/api/status", (req, res) => res.send("Server is Live"));
app.use("/api/auth", userRouter);
app.use("/api/messages", messageRouter);

// 404 for unknown API routes
app.use("/api", (req, res) => res.status(404).json({ success: false, message: "Route not found" }));

// Central error handler (bad JSON, payload too large, anything unexpected)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    if (err.type === "entity.too.large") {
        return res.status(413).json({ success: false, message: "Upload is too large" });
    }
    if (err.type === "entity.parse.failed" || err instanceof SyntaxError) {
        return res.status(400).json({ success: false, message: "Malformed request body" });
    }
    console.error("[unhandled]", err.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
});

// Connect to MongoDB
const connected = await connnectDB();
if (!connected) {
    console.error("Could not start without a database connection.");
    process.exit(1);
}

// Start the server
const PORT = process.env.PORT || 5000;
const HOST = process.env.NODE_ENV === "production" ? "0.0.0.0" : "localhost";
server.listen(PORT, HOST, () => console.log(`Server is Running on http://${HOST}:${PORT}`));

export { io, getOnlineUserIds };
// Export server for Vercel
export default server;
