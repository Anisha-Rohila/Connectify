import { useEffect, useRef, useState } from "react";

// Lightweight built-in emoji picker (no external dependency).
const CATEGORIES = [
    {
        id: "smileys", icon: "😀", label: "Smileys",
        emojis: "😀 😃 😄 😁 😆 😅 😂 🤣 😊 🙂 😉 😍 🥰 😘 😎 🤩 🥳 😇 🤔 🤗 😴 😌 😋 😜 🤪 😏 😬 🙄 😢 😭 😤 😡 🥺 😱 🤯 😮 😳 😅 🤝".split(" "),
    },
    {
        id: "gestures", icon: "👍", label: "Gestures",
        emojis: "👍 👎 👏 🙌 🙏 🤞 ✌️ 🤟 👌 👋 🤙 💪 🫶 🤲 ☝️ 👀 🫡 🙋".split(" "),
    },
    {
        id: "hearts", icon: "❤️", label: "Hearts",
        emojis: "❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💖 💗 💓 💕 💞 💯 ✨ 🔥 ⭐ 🌟".split(" "),
    },
    {
        id: "things", icon: "🎉", label: "Objects",
        emojis: "🎉 🎊 🎁 🎂 ☕ 🍕 🍔 🍿 🎵 🎧 📸 💻 📱 💡 📌 ✅ ❌ ⚡ 🚀 🌈 🌸 🌙 ☀️ 🏆".split(" "),
    },
];

const EmojiPicker = ({ onSelect, onClose, className = "" }) => {
    const [active, setActive] = useState(CATEGORIES[0].id);
    const ref = useRef(null);

    // close on outside click / Escape
    useEffect(() => {
        const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose?.(); };
        const onKey = (e) => { if (e.key === "Escape") onClose?.(); };
        document.addEventListener("mousedown", onDown);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onDown);
            document.removeEventListener("keydown", onKey);
        };
    }, [onClose]);

    const category = CATEGORIES.find((c) => c.id === active);

    return (
        <div ref={ref} role="dialog" aria-label="Emoji picker"
            className={`glass animate-pop z-30 w-72 max-w-[calc(100vw-2rem)] rounded-2xl p-2 shadow-2xl ${className}`}>
            <div className="mb-2 flex gap-1 border-b border-line-soft pb-2">
                {CATEGORIES.map((c) => (
                    <button key={c.id} type="button" title={c.label} aria-label={c.label}
                        onClick={() => setActive(c.id)}
                        className={`flex-1 rounded-lg py-1.5 text-lg transition ${active === c.id ? "bg-accent/25" : "hover:bg-white/5"}`}>
                        {c.icon}
                    </button>
                ))}
            </div>
            <div className="grid max-h-48 grid-cols-8 gap-0.5 overflow-y-auto">
                {category.emojis.map((emoji, i) => (
                    <button key={`${emoji}-${i}`} type="button" onClick={() => onSelect(emoji)}
                        className="rounded-lg p-1 text-xl transition hover:scale-110 hover:bg-white/10">
                        {emoji}
                    </button>
                ))}
            </div>
        </div>
    );
};

export default EmojiPicker;
