import Message from "../models/Message.js";
import User from "../models/User.js";
import { uploadImage, UploadNotConfiguredError } from "../lib/cloudinary.js";
import { emitToUser, isUserOnline } from "../lib/socket.js";
import { ok, fail, serverError } from "../lib/response.js";
import {
    ALLOWED_REACTIONS,
    MAX_MESSAGE_LENGTH,
    cleanText,
    isValidObjectId,
    validateImageDataUrl,
} from "../lib/validators.js";

const REPLY_PREVIEW_FIELDS = "text image senderId createdAt";
const populateReply = { path: "replyTo", select: REPLY_PREVIEW_FIELDS };

// Get all users except logged in user (with last message + unseen counts in ONE aggregation):
export const getUsersForSidebar = async (req, res) => {
    try {
        const userId = req.user._id;

        const [users, stats] = await Promise.all([
            User.find({ _id: { $ne: userId } }),
            Message.aggregate([
                { $match: { $or: [{ senderId: userId }, { receiverId: userId }] } },
                { $sort: { createdAt: -1 } },
                {
                    $group: {
                        _id: { $cond: [{ $eq: ["$senderId", userId] }, "$receiverId", "$senderId"] },
                        last: { $first: "$$ROOT" },
                        unseen: {
                            $sum: {
                                $cond: [
                                    { $and: [{ $eq: ["$receiverId", userId] }, { $ne: ["$seen", true] }] },
                                    1,
                                    0,
                                ],
                            },
                        },
                    },
                },
            ]),
        ]);

        const statsByUser = new Map(stats.map((s) => [String(s._id), s]));
        const unseenMessages = {};

        const filteredUsers = users.map((user) => {
            const json = user.toJSON();
            const stat = statsByUser.get(String(user._id));
            if (stat) {
                if (stat.unseen > 0) unseenMessages[user._id] = stat.unseen;
                json.lastMessage = {
                    text: stat.last.text || "",
                    hasImage: Boolean(stat.last.image),
                    senderId: stat.last.senderId,
                    createdAt: stat.last.createdAt,
                };
            }
            return json;
        });

        // Most recent conversations first, then everyone else alphabetically
        filteredUsers.sort((a, b) => {
            const at = a.lastMessage ? new Date(a.lastMessage.createdAt).getTime() : 0;
            const bt = b.lastMessage ? new Date(b.lastMessage.createdAt).getTime() : 0;
            if (at !== bt) return bt - at;
            return a.fullName.localeCompare(b.fullName);
        });

        return ok(res, { users: filteredUsers, unseenMessages });
    } catch (error) {
        return serverError(res, error, "getUsersForSidebar");
    }
};

// Get all the messages for the selected user (and mark theirs as seen):
export const getMessages = async (req, res) => {
    try {
        const { id: selectedUserId } = req.params;
        const myId = req.user._id;
        if (!isValidObjectId(selectedUserId)) return fail(res, 400, "Invalid user id");

        const messages = await Message.find({
            $or: [
                { senderId: myId, receiverId: selectedUserId },
                { senderId: selectedUserId, receiverId: myId },
            ],
        })
            .sort({ createdAt: 1 })
            .populate(populateReply);

        // Mark the other person's unseen messages as seen and tell them about it
        const unseenIds = messages
            .filter((m) => String(m.senderId) === selectedUserId && !m.seen)
            .map((m) => m._id);

        if (unseenIds.length > 0) {
            const now = new Date();
            await Message.updateMany(
                { _id: { $in: unseenIds } },
                { seen: true, seenAt: now, delivered: true, deliveredAt: now }
            );
            emitToUser(selectedUserId, "messagesSeen", { by: String(myId), messageIds: unseenIds });
            messages.forEach((m) => {
                if (unseenIds.some((id) => id.equals(m._id))) {
                    m.seen = true;
                    m.delivered = true;
                }
            });
        }

        return ok(res, { messages });
    } catch (error) {
        return serverError(res, error, "getMessages");
    }
};

// API to mark a single message as seen using message id (only the receiver may do this):
export const markMessageAsSeen = async (req, res) => {
    try {
        const { id } = req.params;
        if (!isValidObjectId(id)) return fail(res, 400, "Invalid message id");

        const message = await Message.findOneAndUpdate(
            { _id: id, receiverId: req.user._id },
            { seen: true, seenAt: new Date(), delivered: true },
            { new: true }
        );
        if (!message) return fail(res, 404, "Message not found");

        emitToUser(message.senderId, "messagesSeen", { by: String(req.user._id), messageIds: [message._id] });
        return ok(res, {});
    } catch (error) {
        return serverError(res, error, "markMessageAsSeen");
    }
};

// Send message to selected User:
export const sendMessage = async (req, res) => {
    try {
        const receiverId = req.params.id;
        const senderId = req.user._id;
        const text = cleanText(req.body?.text);
        const { image, replyTo } = req.body || {};

        if (!isValidObjectId(receiverId)) return fail(res, 400, "Invalid user id");
        if (String(senderId) === receiverId) return fail(res, 400, "You cannot message yourself");
        if (!text && !image) return fail(res, 400, "Message cannot be empty");
        if (text.length > MAX_MESSAGE_LENGTH) {
            return fail(res, 400, `Message is too long (max ${MAX_MESSAGE_LENGTH} characters)`);
        }

        const receiverExists = await User.exists({ _id: receiverId });
        if (!receiverExists) return fail(res, 404, "Recipient not found");

        // Reply: the quoted message must belong to this very conversation
        let replyToId = null;
        if (replyTo) {
            if (!isValidObjectId(replyTo)) return fail(res, 400, "Invalid reply target");
            const quoted = await Message.findOne({
                _id: replyTo,
                $or: [
                    { senderId, receiverId },
                    { senderId: receiverId, receiverId: senderId },
                ],
            }).select("_id");
            if (!quoted) return fail(res, 404, "The message you are replying to was not found");
            replyToId = quoted._id;
        }

        let imageUrl = "";
        if (image) {
            const check = validateImageDataUrl(image);
            if (!check.ok) return fail(res, 400, check.error);
            try {
                imageUrl = await uploadImage(image, "connectify/messages");
            } catch (error) {
                if (error instanceof UploadNotConfiguredError) return fail(res, 503, error.message);
                console.error("[message] upload failed:", error.message);
                return fail(res, 502, "Could not upload the image. Please try again.");
            }
        }

        // "Delivered" is only true if the receiver has a live socket right now.
        const delivered = isUserOnline(receiverId);

        const created = await Message.create({
            senderId,
            receiverId,
            text,
            image: imageUrl,
            replyTo: replyToId,
            delivered,
            deliveredAt: delivered ? new Date() : null,
        });
        const newMessage = await Message.findById(created._id).populate(populateReply);

        // Emit the new message to all the receiver's connected sockets
        emitToUser(receiverId, "newMessage", newMessage);

        return ok(res, { newMessage }, 201);
    } catch (error) {
        return serverError(res, error, "sendMessage");
    }
};

// Add / change / remove my reaction on a message (clicking the same emoji again removes it):
export const reactToMessage = async (req, res) => {
    try {
        const { id } = req.params;
        const { emoji } = req.body || {};
        const myId = req.user._id;

        if (!isValidObjectId(id)) return fail(res, 400, "Invalid message id");
        if (!ALLOWED_REACTIONS.includes(emoji)) return fail(res, 400, "Unsupported reaction");

        const message = await Message.findById(id);
        if (!message) return fail(res, 404, "Message not found");

        const isParticipant =
            String(message.senderId) === String(myId) || String(message.receiverId) === String(myId);
        if (!isParticipant) return fail(res, 403, "You are not part of this conversation");

        const existing = message.reactions.find((r) => String(r.userId) === String(myId));
        message.reactions = message.reactions.filter((r) => String(r.userId) !== String(myId));
        if (!existing || existing.emoji !== emoji) {
            message.reactions.push({ userId: myId, emoji });
        }
        await message.save();

        const otherId = String(message.senderId) === String(myId) ? message.receiverId : message.senderId;
        const payload = { messageId: String(message._id), reactions: message.reactions };
        emitToUser(otherId, "messageReaction", payload);

        return ok(res, payload);
    } catch (error) {
        return serverError(res, error, "reactToMessage");
    }
};
