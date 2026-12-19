import { useContext, useMemo, useState } from "react";
import { AuthContext } from "../../context/AuthContext";
import { ChatContext } from "../../context/ChatContext";
import Avatar from "./Avatar";
import ImageLightbox from "./ImageLightbox";
import { EmptyState } from "./Feedback";
import { CloseIcon, GalleryIcon, ImageIcon, UserIcon } from "./Icons";
import { presenceLabel } from "../lib/utils";

const RightSidebar = ({ className = "", onClose }) => {
    const { onlineUsers } = useContext(AuthContext);
    const { selectedUser, messages } = useContext(ChatContext);
    const [lightbox, setLightbox] = useState(null);

    // Every image shared in this conversation (both directions), newest first
    const media = useMemo(
        () => messages.filter((m) => m.image).map((m) => ({ id: m._id, url: m.image })).reverse(),
        [messages]
    );

    if (!selectedUser) {
        return (
            <aside className={`min-h-0 flex-col items-center justify-center border-l border-line bg-panel/60 p-6 ${className}`}>
                {onClose && <button className="icon-btn absolute right-3 top-3 xl:hidden" onClick={onClose} aria-label="Close panel"><CloseIcon /></button>}
                <EmptyState icon={<UserIcon />} title="No contact selected" description="Select a conversation to see profile details and shared media." />
            </aside>
        );
    }

    const online = onlineUsers.includes(selectedUser._id);

    return (
        <aside className={`min-h-0 flex-col overflow-y-auto border-l border-line bg-panel/90 xl:bg-panel/60 ${className}`}>
            <div className="flex items-center justify-between px-4 pt-4 xl:hidden">
                <p className="text-sm font-medium text-soft">Contact info</p>
                <button className="icon-btn" onClick={onClose} aria-label="Close panel"><CloseIcon /></button>
            </div>

            <div className="flex flex-col items-center gap-3 px-5 pb-5 pt-6 text-center">
                <Avatar user={selectedUser} size={96} online={online} />
                <div>
                    <p className="flex items-center justify-center gap-2 text-lg font-semibold">
                        {selectedUser.fullName}
                    </p>
                    <p className={`mt-0.5 text-xs ${online ? "text-online" : "text-soft"}`}>{presenceLabel(selectedUser, online)}</p>
                </div>
                {selectedUser.isDemo && (
                    <span className="rounded-full border border-accent/40 bg-accent/15 px-3 py-0.5 text-[0.7rem] font-medium text-accent">Demo account</span>
                )}
                {selectedUser.statusMessage && (
                    <p className="rounded-xl border border-line-soft bg-white/5 px-3 py-1.5 text-xs text-ink">“{selectedUser.statusMessage}”</p>
                )}
            </div>

            <div className="mx-5 border-t border-line-soft py-4">
                <p className="mb-1 text-[0.68rem] font-semibold uppercase tracking-wider text-mute">About</p>
                <p className="text-sm leading-relaxed text-soft">{selectedUser.bio || "This person has not added a bio yet."}</p>
            </div>

            <div className="mx-5 border-t border-line-soft py-4">
                <p className="mb-3 flex items-center justify-between text-[0.68rem] font-semibold uppercase tracking-wider text-mute">
                    <span className="flex items-center gap-1.5"><GalleryIcon size={14} /> Shared media</span>
                    <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs normal-case tracking-normal text-accent" aria-label={`${media.length} shared images`}>{media.length}</span>
                </p>
                {media.length === 0 ? (
                    <EmptyState className="!py-6" icon={<ImageIcon />} title="No shared media" description="Images you exchange will show up here." />
                ) : (
                    <div className="grid grid-cols-3 gap-1.5">
                        {media.map((m) => (
                            <button key={m.id} type="button" onClick={() => setLightbox(m.url)} className="aspect-square overflow-hidden rounded-lg border border-line-soft" aria-label="Open shared image">
                                <img src={m.url} alt="Shared" loading="lazy" className="h-full w-full object-cover transition hover:scale-110" />
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <ImageLightbox src={lightbox} onClose={() => setLightbox(null)} />
        </aside>
    );
};

export default RightSidebar;
