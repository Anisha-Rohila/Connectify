// Connectify logo: purple-gradient chat bubble mark + wordmark.
import { useId } from "react";

export const LogoMark = ({ size = 36, className = "" }) => {
    const gradientId = useId();
    return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} role="img" aria-label="Connectify logo">
            <defs>
                <linearGradient id={gradientId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#8B5CF6" />
                    <stop offset="1" stopColor="#A855F7" />
                </linearGradient>
            </defs>
            <rect width="64" height="64" rx="16" fill={`url(#${gradientId})`} />
            <path d="M32 14c-10.5 0-19 7.2-19 16.2 0 4.6 2.3 8.8 6 11.7L17.5 50l8.3-4.2c2 .5 4.1.8 6.2.8 10.5 0 19-7.2 19-16.2S42.5 14 32 14Z" fill="#fff" />
            <circle cx="23.5" cy="30.5" r="3" fill="#8B5CF6" />
            <circle cx="32" cy="30.5" r="3" fill="#A855F7" />
            <circle cx="40.5" cy="30.5" r="3" fill="#8B5CF6" />
        </svg>
    );
};

const Logo = ({ size = 36, showTagline = false, className = "" }) => (
    <div className={`flex items-center gap-3 ${className}`}>
        <LogoMark size={size} />
        <div className="leading-tight">
            <p className="text-xl font-bold tracking-tight text-ink">Connectify</p>
            {showTagline && <p className="text-xs text-soft">Connect Beyond Conversations.</p>}
        </div>
    </div>
);

export default Logo;
