import { useEffect } from "react";
import { CloseIcon } from "./Icons";

const ImageLightbox = ({ src, onClose }) => {
    useEffect(() => {
        if (!src) return;
        const onKey = (e) => { if (e.key === "Escape") onClose(); };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [src, onClose]);

    if (!src) return null;
    return (
        <div className="fixed inset-0 z-50 flex animate-pop items-center justify-center bg-black/85 p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label="Image preview">
            <button className="icon-btn absolute right-4 top-4 bg-white/10" onClick={onClose} aria-label="Close preview"><CloseIcon /></button>
            <img src={src} alt="Shared media preview" className="max-h-full max-w-full rounded-xl object-contain" onClick={(e) => e.stopPropagation()} />
        </div>
    );
};

export default ImageLightbox;
