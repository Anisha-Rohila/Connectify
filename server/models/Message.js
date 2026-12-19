import mongoose from "mongoose";

const reactionSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        emoji: { type: String, required: true },
    },
    { _id: false }
);

const messageSchema = new mongoose.Schema(
    {
        senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        receiverId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        text: { type: String, default: "", maxlength: 2000 },
        image: { type: String, default: "" },
        // Status flow: sent -> delivered (receiver had a live socket) -> seen (receiver opened chat)
        delivered: { type: Boolean, default: false },
        deliveredAt: { type: Date, default: null },
        seen: { type: Boolean, default: false },
        seenAt: { type: Date, default: null },
        reactions: { type: [reactionSchema], default: [] },
        replyTo: { type: mongoose.Schema.Types.ObjectId, ref: "Message", default: null },
    },
    { timestamps: true }
);

messageSchema.index({ senderId: 1, receiverId: 1, createdAt: 1 });
messageSchema.index({ receiverId: 1, seen: 1 });

// Derived field sent to the client: "sent" | "delivered" | "seen"
messageSchema.virtual("status").get(function () {
    if (this.seen) return "seen";
    if (this.delivered) return "delivered";
    return "sent";
});

messageSchema.set("toJSON", {
    virtuals: true,
    transform: (_doc, ret) => {
        delete ret.id;
        delete ret.__v;
        return ret;
    },
});

const Message = mongoose.models.Message || mongoose.model("Message", messageSchema);

export default Message;
