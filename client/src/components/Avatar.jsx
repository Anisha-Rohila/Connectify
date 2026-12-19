import { useState } from "react";

const hueFor = (text = "") => {
    let h = 0;
    for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) % 360;
    return h;
};

const initialsOf = (name = "?") =>
    name.trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase() || "?";

/**
 * Round avatar with image or generated initials fallback.
 * `online` (true/false) draws a presence dot; leave undefined to hide it.
 */
const Avatar = ({ user, size = 40, online, className = "" }) => {
    const [failed, setFailed] = useState(false);
    const name = user?.fullName || "User";
    const hue = hueFor(name);
    const showImage = user?.profilePic && !failed;
    const dot = Math.max(9, Math.round(size * 0.26));

    return (
        <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }}>
            {showImage ? (
                <img
                    src={user.profilePic}
                    alt={name}
                    onError={() => setFailed(true)}
                    className="h-full w-full rounded-full object-cover ring-1 ring-white/10"
                />
            ) : (
                <div
                    className="flex h-full w-full items-center justify-center rounded-full font-semibold text-white ring-1 ring-white/10"
                    style={{
                        fontSize: size * 0.38,
                        background: `linear-gradient(135deg, hsl(${hue} 65% 52%), hsl(${(hue + 40) % 360} 65% 36%))`,
                    }}
                    aria-label={name}
                >
                    {initialsOf(name)}
                </div>
            )}
            {online !== undefined && (
                <span
                    className={`absolute bottom-0 right-0 rounded-full border-2 border-panel ${online ? "bg-online" : "bg-mute"}`}
                    style={{ width: dot, height: dot }}
                    title={online ? "Online" : "Offline"}
                />
            )}
        </div>
    );
};

export default Avatar;
