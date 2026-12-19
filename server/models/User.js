import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        fullName: { type: String, required: true, trim: true, maxlength: 60 },
        password: { type: String, required: true, minlength: 6, select: false },
        profilePic: { type: String, default: "" },
        bio: { type: String, default: "", maxlength: 160 },
        // Short status message shown under the name (e.g. "Busy building something")
        statusMessage: { type: String, default: "", maxlength: 80 },
        // Updated when the user's last socket disconnects
        lastSeen: { type: Date, default: null },
        // true only for accounts created by the seed script (labelled "Demo" in the UI)
        isDemo: { type: Boolean, default: false },
    },
    { timestamps: true }
);

// Never leak the password hash (or __v) in API responses.
userSchema.set("toJSON", {
    transform: (_doc, ret) => {
        delete ret.password;
        delete ret.__v;
        return ret;
    },
});

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
