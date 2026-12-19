import { memo, useEffect, useRef, useState } from "react";
import { CheckCheckIcon, CheckIcon, ReplyIcon, SmileIcon } from "./Icons";
import { escapeRegExp, formatMessageTime, REACTIONS } from "../lib/utils";

const StatusTicks = ({ status }) => {
    const label = status === "seen" ? "Seen" : status === "delivered" ? "Delivered" : "Sent";
    return (
        <span title={label} role="img" aria-label={label} data-status={status} className="inline-flex">
            {status === "sent" ? (
                <CheckIcon size={14} className="text-white/60" />
            ) : (
                <CheckCheckIcon size={14} className={status === "seen" ? "text-sky-300" : "text-white/60"} />
            )}
        </span>
    );
};

// Wraps search matches in <mark>
const Highlighted = ({ text, query, active }) => {
    if (!query) return text;
    const parts = text.split(new RegExp(`(${escapeRegExp(query)})`, "gi"));
    return parts.map((part, i) =>
        part.toLowerCase() === query.toLowerCase() ? (
            <mark key={i} className={`rounded px-0.5 text-ink ${active ? "bg-amber-400/70" : "bg-amber-300/35"}`}>{part}</mark>
        ) : (
            <span key={i}>{part}</span>
        )
    );
};

const ReplyQuote = ({ reply, isMine, authUserId, peerName, onJump }) => {
    if (!reply) return null;
    const author = reply.senderId === authUserId ? "You" : peerName;
    return (
        <button type="button" onClick={() => onJump?.(reply._id)}
            className={`mb-1.5 block w-full rounded-lg border-l-2 px-2.5 py-1.5 text-left text-xs ${isMine ? "border-white/70 bg-black/20" : "border-accent bg-white/5"}`}>
            <span className="block font-semibold text-white/90">{author}</span>
            <span className="line-clamp-2 text-white/70">{reply.text || (reply.image ? "Photo" : "Message")}</span>
        </button>
    );
};

const MessageBubble = ({
    message, isMine, authUserId, peerName, query, isActiveMatch,
    onReply, onReact, onImageClick, onJumpToMessage,
}) => {
    const [pickerOpen, setPickerOpen] = useState(false);
    const rootRef = useRef(null);

    useEffect(() => {
        if (!pickerOpen) return;
        const onDown = (e) => { if (rootRef.current && !rootRef.current.contains(e.target)) setPickerOpen(false); };
        document.addEventListener("mousedown", onDown);
        return () => document.removeEventListener("mousedown", onDown);
    }, [pickerOpen]);

    // Group reactions: [{ emoji, count, mine }]
    const grouped = Object.values(
        (message.reactions || []).reduce((acc, r) => {
            const entry = acc[r.emoji] || { emoji: r.emoji, count: 0, mine: false };
            entry.count += 1;
            if (String(r.userId) === String(authUserId)) entry.mine = true;
            acc[r.emoji] = entry;
            return acc;
        }, {})
    );

    const myReaction = grouped.find((g) => g.mine)?.emoji;

    return (
        <div ref={rootRef} id={`msg-${message._id}`}
            className={`group flex w-full animate-fade-up items-end gap-2 ${isMine ? "flex-row-reverse" : "flex-row"}`}>
            <div className={`flex max-w-[78%] flex-col ${isMine ? "items-end" : "items-start"} md:max-w-[70%]`}>
                <div className={`relative rounded-2xl px-3.5 py-2 text-[0.92rem] leading-relaxed shadow-sm ${isActiveMatch ? "ring-2 ring-amber-400/70" : ""} ${
                    isMine
                        ? "rounded-br-md bg-gradient-to-br from-accent to-violet text-white"
                        : "rounded-bl-md border border-line-soft bg-panel-2 text-ink"
                }`}>
                    <ReplyQuote reply={message.replyTo} isMine={isMine} authUserId={authUserId} peerName={peerName} onJump={onJumpToMessage} />

                    {message.image && (
                        <button type="button" onClick={() => onImageClick(message.image)} className="mb-1.5 block overflow-hidden rounded-xl" aria-label="Open image">
                            <img src={message.image} alt="Shared" loading="lazy" className="max-h-64 w-full max-w-[16rem] object-cover transition hover:scale-[1.02]" />
                        </button>
                    )}

                    {message.text && (
                        <p className="whitespace-pre-wrap break-words">
                            <Highlighted text={message.text} query={query} active={isActiveMatch} />
                        </p>
                    )}

                    <div className={`mt-0.5 flex items-center justify-end gap-1 text-[0.68rem] ${isMine ? "text-white/70" : "text-mute"}`}>
                        <span>{formatMessageTime(message.createdAt)}</span>
                        {isMine && <StatusTicks status={message.status || (message.seen ? "seen" : message.delivered ? "delivered" : "sent")} />}
                    </div>
                </div>

                {grouped.length > 0 && (
                    <div className={`-mt-1.5 flex flex-wrap gap-1 ${isMine ? "justify-end pr-2" : "pl-2"}`}>
                        {grouped.map((g) => (
                            <button key={g.emoji} type="button" onClick={() => onReact(message._id, g.emoji)}
                                aria-label={`${g.emoji} ${g.count}${g.mine ? " (you reacted)" : ""}`}
                                className={`flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-xs transition hover:scale-105 ${
                                    g.mine ? "border-accent bg-accent/25" : "border-line-soft bg-panel"
                                }`}>
                                <span>{g.emoji}</span>
                                {g.count > 1 && <span className="text-soft">{g.count}</span>}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Hover actions (always visible on touch devices) */}
            <div className={`relative flex items-center gap-0.5 opacity-0 transition focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-70 ${pickerOpen ? "!opacity-100" : ""}`}>
                <button type="button" className="icon-btn !h-8 !w-8" title="Reply" aria-label="Reply to message" onClick={() => onReply(message)}>
                    <ReplyIcon size={16} />
                </button>
                <button type="button" className="icon-btn !h-8 !w-8" title="React" aria-label="React to message" onClick={() => setPickerOpen((v) => !v)}>
                    <SmileIcon size={16} />
                </button>
                {pickerOpen && (
                    <div className={`glass animate-pop absolute bottom-9 z-20 flex gap-0.5 rounded-full p-1 shadow-xl ${isMine ? "right-0" : "left-0"}`}>
                        {REACTIONS.map((emoji) => (
                            <button key={emoji} type="button" aria-label={`React ${emoji}`}
                                onClick={() => { onReact(message._id, emoji); setPickerOpen(false); }}
                                className={`rounded-full p-1.5 text-lg transition hover:scale-125 ${myReaction === emoji ? "bg-accent/30" : ""}`}>
                                {emoji}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default memo(MessageBubble);
