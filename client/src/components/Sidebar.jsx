import { useContext, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
import { ChatContext } from "../../context/ChatContext";
import Avatar from "./Avatar";
import Logo from "./Logo";
import { EmptyState, UserRowSkeleton } from "./Feedback";
import { ImageIcon, LogoutIcon, SearchIcon, SlidersIcon, UsersIcon, CloseIcon } from "./Icons";
import { formatShortTime, presenceLabel } from "../lib/utils";

const DemoBadge = () => (
    <span className="rounded-md border border-accent/40 bg-accent/15 px-1.5 py-px text-[0.6rem] font-semibold uppercase tracking-wide text-accent">Demo</span>
);

const SectionTitle = ({ children, count }) => (
    <p className="flex items-center justify-between px-4 pb-1.5 pt-4 text-[0.68rem] font-semibold uppercase tracking-wider text-mute">
        <span>{children}</span>
        {count !== undefined && <span className="rounded-full bg-white/5 px-1.5 text-soft">{count}</span>}
    </p>
);

const ConversationRow = ({ user, selected, online, unread, typing, authUserId, onSelect }) => {
    const last = user.lastMessage;
    let preview;
    if (typing) {
        preview = <span className="text-accent">typing…</span>;
    } else if (last) {
        preview = (
            <span className={unread ? "font-medium text-ink" : ""}>
                {last.senderId === authUserId && "You: "}
                {last.hasImage && !last.text ? <ImageIcon size={13} className="mb-0.5 inline" /> : null}
                {last.text || (last.hasImage ? " Photo" : "")}
            </span>
        );
    } else {
        preview = user.statusMessage || presenceLabel(user, online);
    }

    return (
        <button type="button" onClick={() => onSelect(user)} aria-current={selected ? "true" : undefined}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                selected ? "bg-accent/18 ring-1 ring-accent/40" : "hover:bg-white/5"
            }`}>
            <Avatar user={user} size={44} online={online} />
            <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                    <p className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate text-sm font-medium">{user.fullName}</span>
                        {user.isDemo && <DemoBadge />}
                    </p>
                    {last && <span className={`shrink-0 text-[0.68rem] ${unread ? "text-accent" : "text-mute"}`}>{formatShortTime(last.createdAt)}</span>}
                </div>
                <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs text-soft">{preview}</p>
                    {unread > 0 && (
                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent to-violet px-1.5 text-[0.65rem] font-semibold text-white" aria-label={`${unread} unread messages`}>
                            {unread > 99 ? "99+" : unread}
                        </span>
                    )}
                </div>
            </div>
        </button>
    );
};

const Sidebar = ({ className = "" }) => {
    const { authUser, onlineUsers, logout } = useContext(AuthContext);
    const { users, selectedUser, setSelectedUser, unseenMessages, totalUnseen, typingUsers, loadingUsers } = useContext(ChatContext);
    const navigate = useNavigate();
    const [query, setQuery] = useState("");

    const isOnline = (id) => onlineUsers.includes(id);
    const q = query.trim().toLowerCase();

    const { onlineList, recent, others, results } = useMemo(() => {
        const matches = q ? users.filter((u) => u.fullName.toLowerCase().includes(q)) : [];
        return {
            onlineList: users.filter((u) => onlineUsers.includes(u._id)),
            recent: users.filter((u) => u.lastMessage),
            others: users.filter((u) => !u.lastMessage),
            results: matches,
        };
    }, [users, onlineUsers, q]);

    const renderRow = (user) => (
        <ConversationRow key={user._id} user={user} authUserId={authUser?._id}
            selected={selectedUser?._id === user._id} online={isOnline(user._id)}
            unread={unseenMessages[user._id] || 0} typing={Boolean(typingUsers[user._id])} onSelect={setSelectedUser} />
    );

    return (
        <aside className={`flex min-h-0 flex-col border-r border-line bg-panel/60 ${className}`}>
            {/* Brand + unread */}
            <div className="flex items-center justify-between px-4 pb-3 pt-4">
                <Logo size={34} />
                {totalUnseen > 0 && (
                    <span className="rounded-full bg-accent/20 px-2.5 py-1 text-xs font-medium text-accent" title="Unread messages">
                        {totalUnseen} unread
                    </span>
                )}
            </div>

            {/* Search */}
            <div className="px-4 pb-2">
                <div className="relative">
                    <SearchIcon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
                    <input className="field !pl-9 !pr-9" type="search" placeholder="Search people…" aria-label="Search people"
                        value={query} onChange={(e) => setQuery(e.target.value)} />
                    {query && (
                        <button className="absolute right-2 top-1/2 -translate-y-1/2 text-mute hover:text-ink" onClick={() => setQuery("")} aria-label="Clear search">
                            <CloseIcon size={16} />
                        </button>
                    )}
                </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto pb-2">
                {loadingUsers && users.length === 0 ? (
                    <UserRowSkeleton />
                ) : q ? (
                    results.length === 0 ? (
                        <EmptyState icon={<SearchIcon />} title="No matches" description={`Nobody called “${query.trim()}” yet.`} />
                    ) : (
                        <div className="px-2 pt-2">{results.map(renderRow)}</div>
                    )
                ) : users.length === 0 ? (
                    <EmptyState icon={<UsersIcon />} title="No contacts yet" description="When other people sign up they will appear here. You can also run the seed script to add demo accounts." />
                ) : (
                    <>
                        {onlineList.length > 0 && (
                            <>
                                <SectionTitle count={onlineList.length}>Online now</SectionTitle>
                                <div className="flex gap-3 overflow-x-auto px-4 pb-1">
                                    {onlineList.map((u) => (
                                        <button key={u._id} type="button" onClick={() => setSelectedUser(u)} className="flex w-14 shrink-0 flex-col items-center gap-1" title={u.fullName}>
                                            <Avatar user={u} size={44} online />
                                            <span className="w-full truncate text-center text-[0.68rem] text-soft">{u.fullName.split(" ")[0]}</span>
                                        </button>
                                    ))}
                                </div>
                            </>
                        )}
                        {recent.length > 0 && (
                            <>
                                <SectionTitle count={recent.length}>Recent conversations</SectionTitle>
                                <div className="px-2">{recent.map(renderRow)}</div>
                            </>
                        )}
                        {others.length > 0 && (
                            <>
                                <SectionTitle count={others.length}>{recent.length ? "Other people" : "People"}</SectionTitle>
                                <div className="px-2">{others.map(renderRow)}</div>
                            </>
                        )}
                    </>
                )}
            </div>

            {/* Current user + settings + logout */}
            <div className="flex items-center gap-2 border-t border-line p-3">
                <button type="button" onClick={() => navigate("/profile")} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1.5 text-left transition hover:bg-white/5" title="Edit profile">
                    <Avatar user={authUser} size={40} online />
                    <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{authUser?.fullName}</p>
                        <p className="truncate text-xs text-soft">{authUser?.statusMessage || "Set a status"}</p>
                    </div>
                </button>
                <button className="icon-btn" onClick={() => navigate("/profile")} title="Profile & settings" aria-label="Profile and settings"><SlidersIcon /></button>
                <button className="icon-btn hover:!text-danger" onClick={() => logout()} title="Log out" aria-label="Log out"><LogoutIcon /></button>
            </div>
        </aside>
    );
};

export default Sidebar;
