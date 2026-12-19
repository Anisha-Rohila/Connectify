import { useContext, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import toast from "react-hot-toast";
import { AuthContext } from "../../context/AuthContext";
import { AuthShell, Field } from "../components/AuthShell";
import Avatar from "../components/Avatar";
import LegalModal from "../components/LegalModal";
import { Spinner } from "../components/Feedback";
import { CameraIcon, CheckIcon, LockIcon, MailIcon, UserIcon } from "../components/Icons";
import { PASSWORD_RULES, readFileAsDataURL, validateImageFile } from "../lib/utils";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const SignupPage = () => {
    const { login, authUser } = useContext(AuthContext);
    const [form, setForm] = useState({ fullName: "", email: "", password: "", confirmPassword: "" });
    const [profilePic, setProfilePic] = useState(null); // optional data URL
    const [accepted, setAccepted] = useState(false);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [legal, setLegal] = useState(null);
    const fileRef = useRef(null);

    if (authUser) return <Navigate to="/" replace />;

    const set = (key) => (e) => {
        setForm((f) => ({ ...f, [key]: e.target.value }));
        if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
    };

    const onPickFile = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        const problem = validateImageFile(file);
        if (problem) return toast.error(problem);
        try {
            setProfilePic(await readFileAsDataURL(file));
        } catch {
            toast.error("Could not read that image");
        }
    };

    const validate = () => {
        const next = {};
        const name = form.fullName.trim();
        if (name.length < 2) next.fullName = "Full name must be at least 2 characters";
        else if (name.length > 60) next.fullName = "Full name must be 60 characters or fewer";
        if (!form.email.trim()) next.email = "Email is required";
        else if (!EMAIL_RE.test(form.email.trim())) next.email = "Enter a valid email address";
        const failedRule = PASSWORD_RULES.find((r) => !r.test(form.password));
        if (!form.password) next.password = "Password is required";
        else if (failedRule) next.password = failedRule.label.replace(/^./, (c) => c.toLowerCase()).replace(/^/, "Password needs: ");
        if (!form.confirmPassword) next.confirmPassword = "Please confirm your password";
        else if (form.confirmPassword !== form.password) next.confirmPassword = "Passwords do not match";
        if (!accepted) next.terms = "You must accept the Terms and Privacy Policy";
        return next;
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        const found = validate();
        setErrors(found);
        if (Object.keys(found).length) return;

        setLoading(true);
        const result = await login("signup", {
            fullName: form.fullName.trim(),
            email: form.email.trim(),
            password: form.password,
            confirmPassword: form.confirmPassword,
            ...(profilePic ? { profilePic } : {}),
            rememberMe: true,
        });
        setLoading(false);
        if (!result.success && result.errors) setErrors(result.errors);
    };

    return (
        <AuthShell title="Create your account" subtitle="Join Connectify and start connecting."
            footer={<>Already have an account? <Link to="/login" className="font-medium text-accent hover:underline">Log in</Link></>}>
            <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
                {/* Optional profile picture */}
                <div className="flex items-center gap-4">
                    <button type="button" onClick={() => fileRef.current?.click()} className="group relative" aria-label="Choose profile picture">
                        <Avatar user={{ fullName: form.fullName || "Your Name", profilePic }} size={64} />
                        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 transition group-hover:opacity-100"><CameraIcon size={20} /></span>
                    </button>
                    <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden onChange={onPickFile} />
                    <div className="text-sm">
                        <p className="font-medium">Profile picture <span className="text-xs font-normal text-mute">(optional)</span></p>
                        <p className="text-xs text-soft">PNG, JPG, GIF or WEBP up to 5 MB.</p>
                        {profilePic && <button type="button" onClick={() => setProfilePic(null)} className="mt-0.5 text-xs text-accent hover:underline">Remove</button>}
                    </div>
                </div>

                <Field id="fullName" label="Full name" autoComplete="name" placeholder="Jane Doe" icon={<UserIcon size={18} />}
                    value={form.fullName} onChange={set("fullName")} error={errors.fullName} disabled={loading} />
                <Field id="email" label="Email" type="email" autoComplete="email" placeholder="you@example.com" icon={<MailIcon size={18} />}
                    value={form.email} onChange={set("email")} error={errors.email} disabled={loading} />
                <div>
                    <Field id="password" label="Password" type="password" autoComplete="new-password" placeholder="Create a password" icon={<LockIcon size={18} />}
                        value={form.password} onChange={set("password")} error={errors.password} disabled={loading} />
                    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                        {PASSWORD_RULES.map((r) => {
                            const pass = r.test(form.password);
                            return (
                                <li key={r.id} className={`flex items-center gap-1 text-xs transition ${pass ? "text-online" : "text-mute"}`}>
                                    <CheckIcon size={12} className={pass ? "opacity-100" : "opacity-30"} /> {r.label}
                                </li>
                            );
                        })}
                    </ul>
                </div>
                <Field id="confirmPassword" label="Confirm password" type="password" autoComplete="new-password" placeholder="Repeat your password" icon={<LockIcon size={18} />}
                    value={form.confirmPassword} onChange={set("confirmPassword")} error={errors.confirmPassword} disabled={loading} />

                <div>
                    <label className="flex cursor-pointer items-start gap-2.5 text-sm text-soft">
                        <input type="checkbox" checked={accepted} className="mt-0.5 h-4 w-4 accent-accent"
                            onChange={(e) => { setAccepted(e.target.checked); setErrors((er) => ({ ...er, terms: undefined })); }} />
                        <span>
                            I agree to the{" "}
                            <button type="button" className="text-accent hover:underline" onClick={() => setLegal("terms")}>Terms of Use</button>{" "}and{" "}
                            <button type="button" className="text-accent hover:underline" onClick={() => setLegal("privacy")}>Privacy Policy</button>.
                        </span>
                    </label>
                    {errors.terms && <p role="alert" className="mt-1.5 text-xs text-danger">{errors.terms}</p>}
                </div>

                <button type="submit" className="btn-primary mt-1 w-full" disabled={loading}>
                    {loading ? <><Spinner /> Creating account…</> : "Create account"}
                </button>
            </form>
            <LegalModal type={legal} onClose={() => setLegal(null)} />
        </AuthShell>
    );
};

export default SignupPage;
