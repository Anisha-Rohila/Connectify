import { useEffect } from "react";
import { CloseIcon } from "./Icons";

// Short sample Terms & Privacy summary shown from the signup form.
// This is placeholder text for a student / demo project - replace it before any public launch.
const CONTENT = {
    terms: {
        title: "Terms of Use",
        body: [
            "Connectify is a learning and demonstration project. Use it respectfully and do not send unlawful, abusive or harmful content.",
            "You are responsible for the content you send and for keeping your password private.",
            "The service is provided as-is without warranty, and accounts or messages may be removed at any time.",
        ],
    },
    privacy: {
        title: "Privacy Policy",
        body: [
            "We store the details you provide (name, email, optional picture, bio) and your messages so the chat can work.",
            "Passwords are stored only as secure hashes and are never visible to anyone, including administrators.",
            "Images you upload are stored with the configured image-hosting provider. Delete requests can be made to the project owner.",
        ],
    },
};

const LegalModal = ({ type, onClose }) => {
    useEffect(() => {
        if (!type) return;
        const onKey = (e) => { if (e.key === "Escape") onClose(); };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [type, onClose]);

    if (!type) return null;
    const { title, body } = CONTENT[type];
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
            <div className="glass animate-pop w-full max-w-md rounded-2xl p-6" onClick={(e) => e.stopPropagation()}>
                <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-lg font-semibold">{title}</h2>
                    <button className="icon-btn" onClick={onClose} aria-label="Close"><CloseIcon /></button>
                </div>
                <div className="space-y-3 text-sm leading-relaxed text-soft">
                    {body.map((p) => <p key={p}>{p}</p>)}
                </div>
                <p className="mt-4 text-xs text-mute">Sample text for a demo project.</p>
                <button className="btn-primary mt-5 w-full" onClick={onClose}>Got it</button>
            </div>
        </div>
    );
};

export default LegalModal;
