import { useState } from "react";
import Logo from "./Logo";
import { EyeIcon, EyeOffIcon, ChatIcon, ShieldIcon, UsersIcon } from "./Icons";

const FEATURES = [
    { icon: <ChatIcon size={18} />, title: "Real-time messaging", text: "Typing indicators, reactions and replies as they happen." },
    { icon: <UsersIcon size={18} />, title: "Know who is around", text: "Live presence with online status and last seen." },
    { icon: <ShieldIcon size={18} />, title: "Secure by design", text: "JWT sessions and hashed passwords." },
];

// Two-column layout shared by the Login and Signup pages.
export const AuthShell = ({ title, subtitle, children, footer }) => (
    <div className="app-bg min-h-dvh w-full px-4 py-8">
        <div className="mx-auto grid min-h-[calc(100dvh-4rem)] w-full max-w-5xl items-center gap-10 lg:grid-cols-2">
            <div className="hidden flex-col gap-8 lg:flex">
                <Logo size={48} />
                <div>
                    <h1 className="text-4xl font-bold leading-tight tracking-tight">
                        Connect Beyond <span className="bg-gradient-to-r from-accent to-violet bg-clip-text text-transparent">Conversations.</span>
                    </h1>
                    <p className="mt-3 max-w-md text-soft">A modern chat space with the tools you need to talk, react, reply and share.</p>
                </div>
                <ul className="flex flex-col gap-4">
                    {FEATURES.map((f) => (
                        <li key={f.title} className="flex items-start gap-3">
                            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-accent/10 text-accent">{f.icon}</span>
                            <span><span className="block text-sm font-medium">{f.title}</span><span className="text-sm text-soft">{f.text}</span></span>
                        </li>
                    ))}
                </ul>
            </div>

            <div className="glass animate-fade-up mx-auto w-full max-w-md rounded-3xl p-6 shadow-2xl sm:p-8">
                <Logo size={40} showTagline className="mb-6 lg:hidden" />
                <h2 className="text-2xl font-semibold">{title}</h2>
                <p className="mb-6 mt-1 text-sm text-soft">{subtitle}</p>
                {children}
                {footer && <p className="mt-6 text-center text-sm text-soft">{footer}</p>}
            </div>
        </div>
    </div>
);

/** Labelled input with optional leading icon, inline error and show/hide toggle for passwords. */
export const Field = ({ id, label, icon, error, type = "text", hint, ...props }) => {
    const [show, setShow] = useState(false);
    const isPassword = type === "password";
    const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
    return (
        <div>
            <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-soft">{label}</label>
            <div className="relative">
                {icon && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute">{icon}</span>}
                <input id={id} type={isPassword && show ? "text" : type} className={`field ${icon ? "!pl-10" : ""} ${isPassword ? "!pr-11" : ""}`}
                    aria-invalid={error ? "true" : "false"} aria-describedby={describedBy} {...props} />
                {isPassword && (
                    <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}
                        className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-mute transition hover:text-ink">
                        {show ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                    </button>
                )}
            </div>
            {error ? <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-danger">{error}</p>
                : hint ? <p id={`${id}-hint`} className="mt-1.5 text-xs text-mute">{hint}</p> : null}
        </div>
    );
};
