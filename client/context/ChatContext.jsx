import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { AuthContext } from "./AuthContext";
import Avatar from "../src/components/Avatar";
import { getErrorMessage } from "../src/lib/utils";

// eslint-disable-next-line react-refresh/only-export-components
export const ChatContext = createContext();

const TYPING_IDLE_MS = 1500; // stop "typing" this long after the last keystroke
const TYPING_EXPIRE_MS = 5000; // safety: hide a remote typing indicator if "stopTyping" never arrives

const sortUsers = (list) =>
    [...list].sort((a, b) => {
        const at = a.lastMessage ? new Date(a.lastMessage.createdAt).getTime() : 0;
        const bt = b.lastMessage ? new Date(b.lastMessage.createdAt).getTime() : 0;
        if (at !== bt) return bt - at;
        return a.fullName.localeCompare(b.fullName);
    });

export const ChatProvider = ({ children }) => {
    const { axios, socket, authUser, onlineUsers } = useContext(AuthContext);

    const [messages, setMessages] = useState([]);
    const [users, setUsers] = useState([]);
    const [selectedUserId, setSelectedUserId] = useState(null);
    const [unseenMessages, setUnseenMessages] = useState({});
    const [typingUsers, setTypingUsers] = useState({}); // { [userId]: true }
    const [replyingTo, setReplyingTo] = useState(null);
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [loadingMessages, setLoadingMessages] = useState(false);

    const selectedUser = useMemo(
        () => users.find((u) => u._id === selectedUserId) || null,
        [users, selectedUserId]
    );

    // Refs so socket handlers always see the latest values without re-subscribing
    const selectedUserIdRef = useRef(null);
    const usersRef = useRef([]);
    const typingTimers = useRef({});
    const myTypingTimer = useRef(null);
    const isTypingRef = useRef(false);
    useEffect(() => { selectedUserIdRef.current = selectedUserId; }, [selectedUserId]);
    useEffect(() => { usersRef.current = users; }, [users]);

    // ---------- REST helpers ----------

    // Get all users for the sidebar
    const getUsers = useCallback(async () => {
        setLoadingUsers(true);
        try {
            const { data } = await axios.get("/api/messages/users");
            if (data.success) {
                setUsers(sortUsers(data.users));
                setUnseenMessages(data.unseenMessages || {});
            }
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setLoadingUsers(false);
        }
    }, [axios]);

    // Get messages for the selected user (the server marks them as seen)
    const getMessages = useCallback(
        async (userId) => {
            setLoadingMessages(true);
            try {
                const { data } = await axios.get(`/api/messages/${userId}`);
                if (data.success && selectedUserIdRef.current === userId) {
                    setMessages(data.messages);
                    setUnseenMessages((prev) => {
                        const next = { ...prev };
                        delete next[userId];
                        return next;
                    });
                }
            } catch (error) {
                toast.error(getErrorMessage(error));
            } finally {
                setLoadingMessages(false);
            }
        },
        [axios]
    );

    const setSelectedUser = useCallback(
        (user) => {
            const id = user?._id || null;
            selectedUserIdRef.current = id;
            setSelectedUserId(id);
            setMessages([]);
            setReplyingTo(null);
            if (id) getMessages(id);
        },
        [getMessages]
    );

    // Keep the sidebar row (last message preview + ordering) in sync with a message
    const touchConversation = useCallback((peerId, message) => {
        setUsers((prev) =>
            sortUsers(
                prev.map((u) =>
                    u._id === peerId
                        ? {
                              ...u,
                              lastMessage: {
                                  text: message.text || "",
                                  hasImage: Boolean(message.image),
                                  senderId: message.senderId,
                                  createdAt: message.createdAt,
                              },
                          }
                        : u
                )
            )
        );
    }, []);

    // Send message to selected user. Returns true on success.
    const sendMessage = useCallback(
        async ({ text, image }) => {
            if (!selectedUserIdRef.current) return false;
            const peerId = selectedUserIdRef.current;
            try {
                const { data } = await axios.post(`/api/messages/send/${peerId}`, {
                    text,
                    image,
                    replyTo: replyingTo?._id,
                });
                if (data.success) {
                    setMessages((prev) => [...prev, data.newMessage]);
                    touchConversation(peerId, data.newMessage);
                    setReplyingTo(null);
                    return true;
                }
                toast.error(data.message);
            } catch (error) {
                toast.error(getErrorMessage(error));
            }
            return false;
        },
        [axios, replyingTo, touchConversation]
    );

    // Add / change / remove my reaction on a message
    const reactToMessage = useCallback(
        async (messageId, emoji) => {
            try {
                const { data } = await axios.put(`/api/messages/react/${messageId}`, { emoji });
                if (data.success) {
                    setMessages((prev) =>
                        prev.map((m) => (m._id === messageId ? { ...m, reactions: data.reactions } : m))
                    );
                }
            } catch (error) {
                toast.error(getErrorMessage(error));
            }
        },
        [axios]
    );

    // ---------- Typing indicator (outgoing) ----------

    const stopTyping = useCallback(() => {
        clearTimeout(myTypingTimer.current);
        if (isTypingRef.current && socket && selectedUserIdRef.current) {
            socket.emit("stopTyping", { to: selectedUserIdRef.current });
        }
        isTypingRef.current = false;
    }, [socket]);

    // Call on every keystroke in the composer
    const notifyTyping = useCallback(() => {
        if (!socket || !selectedUserIdRef.current) return;
        if (!isTypingRef.current) {
            socket.emit("typing", { to: selectedUserIdRef.current });
            isTypingRef.current = true;
        }
        clearTimeout(myTypingTimer.current);
        myTypingTimer.current = setTimeout(stopTyping, TYPING_IDLE_MS);
    }, [socket, stopTyping]);

    // Stop typing when switching conversations
    useEffect(() => () => stopTyping(), [selectedUserId, stopTyping]);

    // ---------- Socket subscriptions (incoming) ----------

    useEffect(() => {
        if (!socket || !authUser) return;

        const clearRemoteTyping = (userId) => {
            clearTimeout(typingTimers.current[userId]);
            setTypingUsers((prev) => {
                if (!prev[userId]) return prev;
                const next = { ...prev };
                delete next[userId];
                return next;
            });
        };

        const onNewMessage = (newMessage) => {
            const senderId = newMessage.senderId;
            clearRemoteTyping(senderId);
            touchConversation(senderId, newMessage);

            if (selectedUserIdRef.current === senderId) {
                // chat is open: show it and tell the server it was seen
                setMessages((prev) => (prev.some((m) => m._id === newMessage._id) ? prev : [...prev, { ...newMessage, seen: true, status: "seen" }]));
                axios.put(`/api/messages/mark/${newMessage._id}`).catch(() => {});
            } else {
                setUnseenMessages((prev) => ({ ...prev, [senderId]: (prev[senderId] || 0) + 1 }));
                const sender = usersRef.current.find((u) => u._id === senderId);
                toast.custom(
                    (t) => (
                        <button
                            type="button"
                            onClick={() => {
                                toast.dismiss(t.id);
                                if (sender) setSelectedUser(sender);
                            }}
                            className={`glass flex w-80 max-w-[90vw] items-center gap-3 rounded-2xl p-3 text-left shadow-xl transition ${t.visible ? "animate-fade-up" : "opacity-0"}`}
                        >
                            <Avatar user={sender} size={38} />
                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-ink">{sender?.fullName || "New message"}</p>
                                <p className="truncate text-xs text-soft">{newMessage.text || "Sent an image"}</p>
                            </div>
                        </button>
                    ),
                    { duration: 4000 }
                );
            }
        };

        const onTyping = ({ from }) => {
            setTypingUsers((prev) => ({ ...prev, [from]: true }));
            clearTimeout(typingTimers.current[from]);
            typingTimers.current[from] = setTimeout(() => clearRemoteTyping(from), TYPING_EXPIRE_MS);
        };
        const onStopTyping = ({ from }) => clearRemoteTyping(from);

        // The other person opened the chat: their copies of my messages become "seen"
        const onMessagesSeen = ({ messageIds = [] }) => {
            const ids = new Set(messageIds.map(String));
            setMessages((prev) =>
                prev.map((m) => (ids.has(String(m._id)) ? { ...m, seen: true, delivered: true, status: "seen" } : m))
            );
        };

        // The other person came online: my pending messages to them are now "delivered"
        const onMessagesDelivered = ({ to }) => {
            setMessages((prev) =>
                prev.map((m) =>
                    m.receiverId === to && m.senderId === authUser._id && !m.delivered
                        ? { ...m, delivered: true, status: m.seen ? "seen" : "delivered" }
                        : m
                )
            );
        };

        const onMessageReaction = ({ messageId, reactions }) => {
            setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, reactions } : m)));
        };

        const onUserUpdated = ({ user }) => {
            setUsers((prev) => prev.map((u) => (u._id === user._id ? { ...u, ...user } : u)));
        };

        const onUserLastSeen = ({ userId, lastSeen }) => {
            setUsers((prev) => prev.map((u) => (u._id === userId ? { ...u, lastSeen } : u)));
        };

        socket.on("newMessage", onNewMessage);
        socket.on("typing", onTyping);
        socket.on("stopTyping", onStopTyping);
        socket.on("messagesSeen", onMessagesSeen);
        socket.on("messagesDelivered", onMessagesDelivered);
        socket.on("messageReaction", onMessageReaction);
        socket.on("userUpdated", onUserUpdated);
        socket.on("userLastSeen", onUserLastSeen);

        const timers = typingTimers.current;
        return () => {
            socket.off("newMessage", onNewMessage);
            socket.off("typing", onTyping);
            socket.off("stopTyping", onStopTyping);
            socket.off("messagesSeen", onMessagesSeen);
            socket.off("messagesDelivered", onMessagesDelivered);
            socket.off("messageReaction", onMessageReaction);
            socket.off("userUpdated", onUserUpdated);
            socket.off("userLastSeen", onUserLastSeen);
            Object.values(timers).forEach(clearTimeout);
        };
    }, [socket, authUser, axios, touchConversation, setSelectedUser]);

    // Load contacts once logged in; reset everything on logout
    useEffect(() => {
        if (authUser) {
            getUsers();
        } else {
            setUsers([]);
            setMessages([]);
            setSelectedUserId(null);
            setUnseenMessages({});
            setTypingUsers({});
            setReplyingTo(null);
        }
    }, [authUser, getUsers]);

    // Somebody we have not seen before came online (new signup): refresh the contact list
    useEffect(() => {
        if (!authUser) return;
        const known = new Set(usersRef.current.map((u) => u._id));
        const unknown = onlineUsers.some((id) => id !== authUser._id && !known.has(id));
        if (unknown && !loadingUsers) getUsers();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [onlineUsers]);

    // Unread count in the browser tab title
    const totalUnseen = useMemo(
        () => Object.values(unseenMessages).reduce((a, b) => a + b, 0),
        [unseenMessages]
    );
    useEffect(() => {
        document.title = totalUnseen > 0 ? `(${totalUnseen}) Connectify` : "Connectify - Connect Beyond Conversations";
    }, [totalUnseen]);

    const value = {
        messages,
        users,
        selectedUser,
        getUsers,
        getMessages,
        sendMessage,
        setSelectedUser,
        unseenMessages,
        totalUnseen,
        typingUsers,
        notifyTyping,
        stopTyping,
        replyingTo,
        setReplyingTo,
        reactToMessage,
        loadingUsers,
        loadingMessages,
    };

    return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};
