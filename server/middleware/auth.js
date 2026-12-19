import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { fail } from "../lib/response.js";

export const extractToken = (req) => {
    if (req.headers.token) return req.headers.token; // original header kept for compatibility
    const auth = req.headers.authorization;
    if (auth && auth.startsWith("Bearer ")) return auth.slice(7);
    return null;
};

// Middleware to protect routes:
export const protectRoute = async (req, res, next) => {
    try {
        const token = extractToken(req);
        if (!token) return fail(res, 401, "Not authenticated");

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId);
        if (!user) return fail(res, 401, "User no longer exists");

        req.user = user;
        next();
    } catch (error) {
        if (error.name === "TokenExpiredError") return fail(res, 401, "Session expired. Please log in again.");
        if (error.name === "JsonWebTokenError" || error.name === "NotBeforeError") {
            return fail(res, 401, "Invalid token");
        }
        console.error("[auth]", error.message);
        return fail(res, 500, "Authentication failed");
    }
};
