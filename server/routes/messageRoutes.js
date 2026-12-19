import express from "express";
import { protectRoute } from "../middleware/auth.js";
import {
    getMessages,
    getUsersForSidebar,
    markMessageAsSeen,
    reactToMessage,
    sendMessage,
} from "../controllers/messageController.js";

const messageRouter = express.Router();

messageRouter.get("/users", protectRoute, getUsersForSidebar);
messageRouter.get("/:id", protectRoute, getMessages);
messageRouter.put("/mark/:id", protectRoute, markMessageAsSeen);
messageRouter.put("/react/:id", protectRoute, reactToMessage);
messageRouter.post("/send/:id", protectRoute, sendMessage);

export default messageRouter;
