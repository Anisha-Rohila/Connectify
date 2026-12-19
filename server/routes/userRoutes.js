import express from "express";
import { checkAuth, login, signup, updateProfile } from "../controllers/userController.js";
import { protectRoute } from "../middleware/auth.js";
import { rateLimit } from "../lib/rateLimit.js";

const userRouter = express.Router();

// Brute-force protection on the credential endpoints
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 40 });

userRouter.post("/signup", authLimiter, signup);
userRouter.post("/login", authLimiter, login);
userRouter.put("/update-profile", protectRoute, updateProfile);
userRouter.get("/check", protectRoute, checkAuth);

export default userRouter;
