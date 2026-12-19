// Pure validation helpers (no database access) so they can be unit-tested easily.

export const ALLOWED_REACTIONS = ["❤️", "😂", "👍", "😮", "😢"];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB decoded
export const MAX_MESSAGE_LENGTH = 2000;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OBJECT_ID_RE = /^[a-f\d]{24}$/i;
const IMAGE_DATA_URL_RE = /^data:image\/(png|jpe?g|gif|webp);base64,([A-Za-z0-9+/=\r\n]+)$/i;

export const isValidObjectId = (id) => typeof id === "string" && OBJECT_ID_RE.test(id);

export const normalizeEmail = (email) =>
    typeof email === "string" ? email.trim().toLowerCase() : "";

export const cleanText = (value) => (typeof value === "string" ? value.trim() : "");

export const isValidEmail = (email) => EMAIL_RE.test(email) && email.length <= 254;

/** Password policy for NEW passwords: 8+ chars, at least one letter and one number. */
export const validatePasswordStrength = (password) => {
    if (typeof password !== "string" || password.length === 0) return "Password is required";
    if (password.length < 8) return "Password must be at least 8 characters";
    if (password.length > 128) return "Password is too long";
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        return "Password must contain at least one letter and one number";
    }
    return null;
};

/**
 * Validates a base64 image data-URL. Returns { ok, error, bytes }.
 * Only png / jpeg / gif / webp are accepted, max 5 MB.
 */
export const validateImageDataUrl = (value) => {
    if (typeof value !== "string" || value.length === 0) {
        return { ok: false, error: "Invalid image" };
    }
    const match = IMAGE_DATA_URL_RE.exec(value);
    if (!match) {
        return { ok: false, error: "Only PNG, JPG, GIF or WEBP images are allowed" };
    }
    const base64 = match[2].replace(/[\r\n]/g, "");
    const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
    const bytes = Math.floor((base64.length * 3) / 4) - padding;
    if (bytes > MAX_IMAGE_BYTES) {
        return { ok: false, error: "Image is too large (max 5 MB)" };
    }
    return { ok: true, bytes };
};

export const validateSignup = (body = {}) => {
    const errors = {};
    const fullName = cleanText(body.fullName);
    const email = normalizeEmail(body.email);
    const bio = cleanText(body.bio);
    const { password, confirmPassword } = body;

    if (fullName.length < 2) errors.fullName = "Full name must be at least 2 characters";
    else if (fullName.length > 60) errors.fullName = "Full name must be 60 characters or fewer";

    if (!email) errors.email = "Email is required";
    else if (!isValidEmail(email)) errors.email = "Enter a valid email address";

    const passwordError = validatePasswordStrength(password);
    if (passwordError) errors.password = passwordError;

    if (confirmPassword !== undefined && confirmPassword !== password) {
        errors.confirmPassword = "Passwords do not match";
    }

    if (bio.length > 160) errors.bio = "Bio must be 160 characters or fewer";

    return { errors, values: { fullName, email, bio } };
};

export const validateProfileUpdate = (body = {}) => {
    const errors = {};
    const values = {};

    if (body.fullName !== undefined) {
        const fullName = cleanText(body.fullName);
        if (fullName.length < 2) errors.fullName = "Full name must be at least 2 characters";
        else if (fullName.length > 60) errors.fullName = "Full name must be 60 characters or fewer";
        else values.fullName = fullName;
    }
    if (body.bio !== undefined) {
        const bio = cleanText(body.bio);
        if (bio.length > 160) errors.bio = "Bio must be 160 characters or fewer";
        else values.bio = bio;
    }
    if (body.statusMessage !== undefined) {
        const statusMessage = cleanText(body.statusMessage);
        if (statusMessage.length > 80) errors.statusMessage = "Status must be 80 characters or fewer";
        else values.statusMessage = statusMessage;
    }
    return { errors, values };
};

export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
