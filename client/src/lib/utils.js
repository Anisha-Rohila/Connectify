// Helper functions shared across the UI

const pad = (n) => String(n).padStart(2, "0");

/** "14:05"-style time (kept from the original app) */
export function formatMessageTime(date) {
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
}

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const DAY = 24 * 60 * 60 * 1000;

/** Day separator label: Today / Yesterday / 12 Mar 2026 */
export function formatDayLabel(date) {
    const d = new Date(date);
    const diff = Math.round((startOfDay(new Date()) - startOfDay(d)) / DAY);
    if (diff === 0) return "Today";
    if (diff === 1) return "Yesterday";
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export const isSameDay = (a, b) => startOfDay(new Date(a)) === startOfDay(new Date(b));

/** Short time for conversation rows: 14:05 / Yesterday / 12 Mar */
export function formatShortTime(date) {
    if (!date) return "";
    const d = new Date(date);
    const diff = Math.round((startOfDay(new Date()) - startOfDay(d)) / DAY);
    if (diff === 0) return formatMessageTime(d);
    if (diff === 1) return "Yesterday";
    if (diff < 7) return d.toLocaleDateString("en-US", { weekday: "short" });
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** "last seen today at 14:05" */
export function formatLastSeen(date) {
    if (!date) return "Offline";
    const d = new Date(date);
    const diff = Math.round((startOfDay(new Date()) - startOfDay(d)) / DAY);
    const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    if (diff === 0) return `Last seen today at ${time}`;
    if (diff === 1) return `Last seen yesterday at ${time}`;
    return `Last seen ${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} at ${time}`;
}

/**
 * Presence text for a user. Demo accounts are never presented as genuinely online:
 * unless a demo user is really connected, they show a labelled "Demo account" state.
 */
export function presenceLabel(user, isOnline) {
    if (isOnline) return "Online";
    if (user?.isDemo) return "Demo account · offline";
    return formatLastSeen(user?.lastSeen);
}

export const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"];
export const MAX_IMAGE_MB = 5;

/** Returns an error string, or null if the file is an acceptable image. */
export function validateImageFile(file) {
    if (!file) return "No file selected";
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return "Only PNG, JPG, GIF or WEBP images are allowed";
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `Image must be smaller than ${MAX_IMAGE_MB} MB`;
    return null;
}

export const readFileAsDataURL = (file) =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Could not read the file"));
        reader.readAsDataURL(file);
    });

/** Extracts the most useful message from an axios error */
export const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    (error?.code === "ERR_NETWORK" ? "Cannot reach the server. Is it running?" : error?.message) ||
    "Something went wrong";

export const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const PASSWORD_RULES = [
    { id: "len", label: "At least 8 characters", test: (p) => p.length >= 8 },
    { id: "letter", label: "Contains a letter", test: (p) => /[A-Za-z]/.test(p) },
    { id: "number", label: "Contains a number", test: (p) => /\d/.test(p) },
];

export const REACTIONS = ["❤️", "😂", "👍", "😮", "😢"];
