import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Message from "../models/Message.js";
import { isValidObjectId } from "./validators.js";

// userId -> Set of socket ids (a user can be connected from several tabs/devices)
const onlineSockets = new Map();

export let io = null;

export const isUserOnline = (userId) => onlineSockets.has(String(userId));
export const getOnlineUserIds = () => Array.from(onlineSockets.keys());

export const emitToUser = (userId, event, payload) => {
    if (!io) return false;
    const sockets = onlineSockets.get(String(userId));
    if (!sockets || sockets.size === 0) return false;
    for (const socketId of sockets) io.to(socketId).emit(event, payload);
    return true;
};

export const broadcast = (event, payload) => io?.emit(event, payload);

// When a user comes online, every message waiting for them becomes "delivered".
const markPendingAsDelivered = async (userId) => {
    const pending = await Message.find({ receiverId: userId, delivered: false }).select("senderId");
    if (pending.length === 0) return;
    const senders = [...new Set(pending.map((m) => String(m.senderId)))];
    await Message.updateMany(
        { _id: { $in: pending.map((m) => m._id) } },
        { delivered: true, deliveredAt: new Date() }
    );
    for (const senderId of senders) emitToUser(senderId, "messagesDelivered", { to: userId });
};

export const initSocket = (httpServer, corsOrigin) => {
    io = new Server(httpServer, { cors: { origin: corsOrigin, credentials: true } });

    // Authenticate every socket with the same JWT the REST API uses.
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth?.token;
            if (!token) return next(new Error("Unauthorized"));
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const exists = await User.exists({ _id: decoded.userId });
            if (!exists) return next(new Error("Unauthorized"));
            socket.data.userId = String(decoded.userId);
            next();
        } catch {
            next(new Error("Unauthorized"));
        }
    });

    io.on("connection", async (socket) => {
        const userId = socket.data.userId;

        const wasOffline = !onlineSockets.has(userId);
        if (wasOffline) onlineSockets.set(userId, new Set());
        onlineSockets.get(userId).add(socket.id);

        io.emit("getOnlineUsers", getOnlineUserIds());
        if (wasOffline) {
            try {
                await markPendingAsDelivered(userId);
            } catch (error) {
                console.error("[socket] delivered update failed:", error.message);
            }
        }

        // Typing indicator: relayed only to the intended recipient
        socket.on("typing", ({ to } = {}) => {
            if (isValidObjectId(to)) emitToUser(to, "typing", { from: userId });
        });
        socket.on("stopTyping", ({ to } = {}) => {
            if (isValidObjectId(to)) emitToUser(to, "stopTyping", { from: userId });
        });

        socket.on("disconnect", async () => {
            const sockets = onlineSockets.get(userId);
            if (sockets) {
                sockets.delete(socket.id);
                if (sockets.size === 0) {
                    onlineSockets.delete(userId);
                    const lastSeen = new Date();
                    try {
                        await User.findByIdAndUpdate(userId, { lastSeen });
                    } catch (error) {
                        console.error("[socket] lastSeen update failed:", error.message);
                    }
                    io.emit("getOnlineUsers", getOnlineUserIds());
                    io.emit("userLastSeen", { userId, lastSeen });
                }
            }
        });
    });

    return io;
};
