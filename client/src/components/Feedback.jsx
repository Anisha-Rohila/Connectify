// Small feedback components: spinner, full-screen loader, empty state, skeleton rows.
import { LogoMark } from "./Logo";

export const Spinner = ({ size = 18, className = "" }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={`animate-spin ${className}`} role="status" aria-label="Loading">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
        <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
);

export const FullScreenLoader = ({ label = "Loading Connectify..." }) => (
    <div className="app-bg flex h-dvh w-full flex-col items-center justify-center gap-4 text-soft">
        <LogoMark size={56} className="animate-pulse" />
        <div className="flex items-center gap-2 text-sm"><Spinner className="text-accent" /> {label}</div>
    </div>
);

export const EmptyState = ({ icon, title, description, className = "" }) => (
    <div className={`flex flex-col items-center justify-center gap-3 px-6 py-10 text-center ${className}`}>
        {icon && (
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-accent/10 text-accent">
                {icon}
            </div>
        )}
        <p className="text-base font-medium text-ink">{title}</p>
        {description && <p className="max-w-xs text-sm text-soft">{description}</p>}
    </div>
);

export const UserRowSkeleton = ({ count = 5 }) => (
    <div className="flex flex-col gap-3 p-3" aria-busy="true">
        {Array.from({ length: count }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
                <div className="skeleton h-11 w-11 !rounded-full" />
                <div className="flex-1 space-y-2">
                    <div className="skeleton h-3 w-2/5" />
                    <div className="skeleton h-3 w-4/5" />
                </div>
            </div>
        ))}
    </div>
);

export const MessagesSkeleton = () => (
    <div className="flex flex-col gap-4 p-5" aria-busy="true">
        {[["w-52", false], ["w-64", true], ["w-40", false], ["w-56", true]].map(([w, mine], i) => (
            <div key={i} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`skeleton h-10 ${w}`} />
            </div>
        ))}
    </div>
);
