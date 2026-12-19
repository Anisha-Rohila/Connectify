import { useContext, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
import { AuthShell, Field } from "../components/AuthShell";
import { Spinner } from "../components/Feedback";
import { LockIcon, MailIcon } from "../components/Icons";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const LoginPage = () => {
    const { login, authUser } = useContext(AuthContext);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [rememberMe, setRememberMe] = useState(true);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    if (authUser) return <Navigate to="/" replace />;

    const validate = () => {
        const next = {};
        if (!email.trim()) next.email = "Email is required";
        else if (!EMAIL_RE.test(email.trim())) next.email = "Enter a valid email address";
        if (!password) next.password = "Password is required";
        return next;
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        const found = validate();
        setErrors(found);
        if (Object.keys(found).length) return;

        setLoading(true);
        const result = await login("login", { email: email.trim(), password, rememberMe });
        setLoading(false);
        if (!result.success && result.errors) setErrors(result.errors);
    };

    return (
        <AuthShell title="Welcome back" subtitle="Log in to continue your conversations."
            footer={<>New to Connectify? <Link to="/signup" className="font-medium text-accent hover:underline">Create an account</Link></>}>
            <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
                <Field id="email" label="Email" type="email" autoComplete="email" placeholder="you@example.com" icon={<MailIcon size={18} />}
                    value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} disabled={loading} />
                <Field id="password" label="Password" type="password" autoComplete="current-password" placeholder="Your password" icon={<LockIcon size={18} />}
                    value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} disabled={loading} />

                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-soft">
                    <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="h-4 w-4 accent-accent" />
                    Remember me
                </label>

                <button type="submit" className="btn-primary mt-1 w-full" disabled={loading}>
                    {loading ? <><Spinner /> Logging in…</> : "Log in"}
                </button>
            </form>
        </AuthShell>
    );
};

export default LoginPage;
