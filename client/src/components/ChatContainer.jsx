import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { AuthContext } from "../../context/AuthContext";
import { ChatContext } from "../../context/ChatContext";
import Avatar from "./Avatar";
import EmojiPicker from "./EmojiPicker";
import ImageLightbox from "./ImageLightbox";
import MessageBubble from "./MessageBubble";
import Logo from "./Logo";
import { EmptyState, MessagesSkeleton, Spinner } from "./Feedback";
import {
    ArrowLeftIcon, ChatIcon, ChevronDownIcon, ChevronUpIcon, CloseIcon,
    ImageIcon, InfoIcon, SearchIcon, SendIcon, SmileIcon,
} from "./Icons";
import { formatDayLabel, isSameDay, presenceLabel, readFileAsDataURL, validateImageFile } from "../lib/utils";

const TypingBubble = () => (
    <div className="flex animate-fade-up items-end gap-2" aria-live="polite" aria-label="Typing">
        <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-line-soft bg-panel-2 px-4 py-3">
            {[0, 1, 2].map((i) => (
                <span key={i} className="h-1.5 w-1.5 animate-dot rounded-full bg-soft" style={{ animationDelay: `${i * 0.16}s` }} />
            ))}
        </div>
    </div>
);

const ChatContainer = ({ className = "", onToggleInfo }) => {
    const { authUser, onlineUsers } = useContext(AuthContext);
    const {
        messages, selectedUser, setSelectedUser, sendMessage, loadingMessages,
        typingUsers, notifyTyping, stopTyping, replyingTo, setReplyingTo, reactToMessage,
    } = useContext(ChatContext);

    const [text, setText] = useState("");
    const [imagePreview, setImagePreview] = useState(null); // data URL waiting to be sent
    const [emojiOpen, setEmojiOpen] = useState(false);
    const [sending, setSending] = useState(false);
    const [lightbox, setLightbox] = useState(null);

    // in-conversation search
    const [searchOpen, setSearchOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [matchIndex, setMatchIndex] = useState(0);

    const scrollRef = useRef(null);
    const bottomRef = useRef(null);
    const inputRef = useRef(null);
    const fileRef = useRef(null);

    const isOnline = selectedUser ? onlineUsers.includes(selectedUser._id) : false;
    const peerTyping = selectedUser ? Boolean(typingUsers[selectedUser._id]) : false;
    const trimmedQuery = query.trim();

    // Reset composer + search when the conversation changes
    useEffect(() => {
        setText("");
        setImagePreview(null);
        setEmojiOpen(false);
        setSearchOpen(false);
        setQuery("");
        setMatchIndex(0);
    }, [selectedUser?._id]);

    // Messages matching the search query (case-insensitive)
    const matches = useMemo(() => {
        if (!trimmedQuery) return [];
        const needle = trimmedQuery.toLowerCase();
        return messages.filter((m) => m.text && m.text.toLowerCase().includes(needle)).map((m) => m._id);
    }, [messages, trimmedQuery]);

    const activeMatchId = matches.length ? matches[Math.min(matchIndex, matches.length - 1)] : null;

    const scrollToMessage = useCallback((id) => {
        document.getElementById(`msg-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, []);

    // Jump to the active search match
    useEffect(() => {
        if (activeMatchId) scrollToMessage(activeMatchId);
    }, [activeMatchId, scrollToMessage]);

    // Auto-scroll to newest message (not while searching)
    useEffect(() => {
        if (!trimmedQuery) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages.length, peerTyping, trimmedQuery]);

    // Autosize textarea
    useEffect(() => {
        const el = inputRef.current;
        if (!el) return;
        el.style.height = "auto";
        el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
    }, [text]);

    // Focus the composer when a reply is started
    useEffect(() => {
        if (replyingTo) inputRef.current?.focus();
    }, [replyingTo]);

    if (!selectedUser) {
        return (
            <section className={`min-h-0 flex-col items-center justify-center gap-4 bg-base/30 p-8 text-center ${className}`}>
                <Logo size={56} className="flex-col !gap-3 text-center" />
                <p className="text-lg font-medium text-ink">Connect Beyond Conversations.</p>
                <p className="max-w-sm text-sm text-soft">Pick someone from the list to start chatting. Messages are delivered in real time.</p>
            </section>
        );
    }

    const handleSend = async (e) => {
        e?.preventDefault();
        const trimmed = text.trim();
        if ((!trimmed && !imagePreview) || sending) return;
        setSending(true);
        stopTyping();
        const ok = await sendMessage({ text: trimmed, image: imagePreview || undefined });
        setSending(false);
        if (ok) {
            setText("");
            setImagePreview(null);
            setEmojiOpen(false);
            inputRef.current?.focus();
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleFile = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = ""; // allow picking the same file again
        if (!file) return;
        const error = validateImageFile(file);
        if (error) return toast.error(error);
        try {
            setImagePreview(await readFileAsDataURL(file));
        } catch {
            toast.error("Could not read that image");
        }
    };

    const insertEmoji = (emoji) => {
        const el = inputRef.current;
        const start = el?.selectionStart ?? text.length;
        const end = el?.selectionEnd ?? text.length;
        setText((t) => t.slice(0, start) + emoji + t.slice(end));
        notifyTyping();
        requestAnimationFrame(() => {
            el?.focus();
            el?.setSelectionRange(start + emoji.length, start + emoji.length);
        });
    };

    const stepMatch = (dir) => {
        if (!matches.length) return;
        setMatchIndex((i) => (i + dir + matches.length) % matches.length);
    };

    const closeSearch = () => {
        setSearchOpen(false);
        setQuery("");
        setMatchIndex(0);
    };

    return (
        <section className={`relative min-h-0 min-w-0 flex-col bg-base/30 ${className}`}>
            {/* Header */}
            <header className="flex items-center gap-3 border-b border-line bg-panel/50 px-3 py-3 backdrop-blur md:px-5">
                <button className="icon-btn md:hidden" onClick={() => setSelectedUser(null)} aria-label="Back to conversations"><ArrowLeftIcon /></button>
                <Avatar user={selectedUser} size={42} online={isOnline} />
                <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2">
                        <span className="truncate font-medium">{selectedUser.fullName}</span>
                        {selectedUser.isDemo && <span className="rounded-md border border-accent/40 bg-accent/15 px-1.5 py-px text-[0.6rem] font-semibold uppercase tracking-wide text-accent">Demo</span>}
                    </p>
                    <p className={`truncate text-xs ${peerTyping || isOnline ? "text-online" : "text-soft"}`} aria-live="polite">
                        {peerTyping ? "typing…" : presenceLabel(selectedUser, isOnline)}
                    </p>
                </div>
                <button className={`icon-btn ${searchOpen ? "!bg-accent/20 !text-ink" : ""}`} onClick={() => (searchOpen ? closeSearch() : setSearchOpen(true))} title="Search in conversation" aria-label="Search in conversation"><SearchIcon /></button>
                <button className="icon-btn xl:hidden" onClick={onToggleInfo} title="Contact info" aria-label="Contact info"><InfoIcon /></button>
            </header>

            {/* In-conversation search bar */}
            {searchOpen && (
                <div className="flex animate-fade-up items-center gap-2 border-b border-line bg-panel/70 px-3 py-2 md:px-5">
                    <SearchIcon size={16} className="text-mute" />
                    <input autoFocus className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-mute" placeholder="Search in this conversation…"
                        aria-label="Search messages" value={query}
                        onChange={(e) => { setQuery(e.target.value); setMatchIndex(0); }}
                        onKeyDown={(e) => { if (e.key === "Enter") stepMatch(e.shiftKey ? -1 : 1); if (e.key === "Escape") closeSearch(); }} />
                    {trimmedQuery && (
                        <span className="shrink-0 text-xs text-soft">{matches.length ? `${Math.min(matchIndex, matches.length - 1) + 1} / ${matches.length}` : "No results"}</span>
                    )}
                    <button className="icon-btn !h-8 !w-8" onClick={() => stepMatch(-1)} disabled={!matches.length} aria-label="Previous match"><ChevronUpIcon size={16} /></button>
                    <button className="icon-btn !h-8 !w-8" onClick={() => stepMatch(1)} disabled={!matches.length} aria-label="Next match"><ChevronDownIcon size={16} /></button>
                    <button className="icon-btn !h-8 !w-8" onClick={closeSearch} aria-label="Close search"><CloseIcon size={16} /></button>
                </div>
            )}

            {/* Messages */}
            <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-3 py-4 md:px-5">
                {loadingMessages && messages.length === 0 ? (
                    <MessagesSkeleton />
                ) : messages.length === 0 ? (
                    <EmptyState className="m-auto" icon={<ChatIcon />} title={`Say hi to ${selectedUser.fullName.split(" ")[0]}`}
                        description="No messages yet. Send the first one to start the conversation." />
                ) : (
                    messages.map((msg, i) => {
                        const showDay = i === 0 || !isSameDay(messages[i - 1].createdAt, msg.createdAt);
                        return (
                            <div key={msg._id} className="flex flex-col gap-2.5">
                                {showDay && (
                                    <div className="my-1 flex justify-center">
                                        <span className="rounded-full border border-line-soft bg-panel/80 px-3 py-0.5 text-[0.68rem] text-soft">{formatDayLabel(msg.createdAt)}</span>
                                    </div>
                                )}
                                <MessageBubble
                                    message={msg}
                                    isMine={msg.senderId === authUser._id}
                                    authUserId={authUser._id}
                                    peerName={selectedUser.fullName}
                                    query={trimmedQuery}
                                    isActiveMatch={msg._id === activeMatchId}
                                    onReply={setReplyingTo}
                                    onReact={reactToMessage}
                                    onImageClick={setLightbox}
                                    onJumpToMessage={scrollToMessage}
                                />
                            </div>
                        );
                    })
                )}
                {peerTyping && <TypingBubble />}
                <div ref={bottomRef} />
            </div>

            {/* Composer */}
            <form onSubmit={handleSend} className="relative border-t border-line bg-panel/60 px-3 pb-3 pt-2 md:px-5">
                {replyingTo && (
                    <div className="mb-2 flex animate-fade-up items-center gap-2 rounded-xl border-l-2 border-accent bg-white/5 px-3 py-2 text-xs">
                        <div className="min-w-0 flex-1">
                            <p className="font-semibold text-accent">Replying to {replyingTo.senderId === authUser._id ? "yourself" : selectedUser.fullName}</p>
                            <p className="truncate text-soft">{replyingTo.text || "Photo"}</p>
                        </div>
                        <button type="button" className="icon-btn !h-7 !w-7" onClick={() => setReplyingTo(null)} aria-label="Cancel reply"><CloseIcon size={14} /></button>
                    </div>
                )}

                {imagePreview && (
                    <div className="mb-2 flex animate-fade-up items-center gap-3">
                        <div className="relative">
                            <img src={imagePreview} alt="Attachment preview" className="h-16 w-16 rounded-xl border border-line object-cover" />
                            <button type="button" onClick={() => setImagePreview(null)} aria-label="Remove attachment"
                                className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-panel-2 text-soft ring-1 ring-line hover:text-ink">
                                <CloseIcon size={12} />
                            </button>
                        </div>
                        <p className="text-xs text-soft">Image ready to send</p>
                    </div>
                )}

                {emojiOpen && (
                    <div className="absolute bottom-full left-3 mb-2 md:left-5">
                        <EmojiPicker onSelect={insertEmoji} onClose={() => setEmojiOpen(false)} />
                    </div>
                )}

                <div className="flex items-end gap-2">
                    <div className="flex min-w-0 flex-1 items-end gap-1 rounded-2xl border border-line-soft bg-base/60 px-2 py-1.5 transition focus-within:border-accent focus-within:shadow-[0_0_0_3px_rgba(139,92,246,0.2)]">
                        <button type="button" className="icon-btn !h-9 !w-9 shrink-0" onClick={() => setEmojiOpen((v) => !v)} title="Emoji" aria-label="Open emoji picker" aria-expanded={emojiOpen}><SmileIcon /></button>
                        <textarea ref={inputRef} rows={1} value={text} maxLength={2000}
                            onChange={(e) => { setText(e.target.value); if (e.target.value) notifyTyping(); else stopTyping(); }}
                            onKeyDown={handleKeyDown} onBlur={stopTyping}
                            placeholder="Type a message…" aria-label="Message"
                            className="max-h-[120px] min-h-9 min-w-0 flex-1 resize-none bg-transparent py-2 text-sm outline-none placeholder:text-mute" />
                        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden onChange={handleFile} />
                        <button type="button" className="icon-btn !h-9 !w-9 shrink-0" onClick={() => fileRef.current?.click()} title="Attach image" aria-label="Attach image"><ImageIcon /></button>
                    </div>
                    <button type="submit" disabled={sending || (!text.trim() && !imagePreview)} aria-label="Send message"
                        className="btn-primary !h-11 !w-11 shrink-0 !rounded-full !p-0">
                        {sending ? <Spinner size={18} /> : <SendIcon size={18} />}
                    </button>
                </div>
            </form>

            <ImageLightbox src={lightbox} onClose={() => setLightbox(null)} />
        </section>
    );
};

export default ChatContainer;
