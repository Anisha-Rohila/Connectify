import { useContext, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { AuthContext } from "../../context/AuthContext";
import Avatar from "../components/Avatar";
import Logo from "../components/Logo";
import { Field } from "../components/AuthShell";
import { Spinner } from "../components/Feedback";
import { ArrowLeftIcon, CameraIcon, LogoutIcon, MailIcon, UserIcon } from "../components/Icons";
import { readFileAsDataURL, validateImageFile } from "../lib/utils";

const ProfilePage = () => {
    const { authUser, updateProfile, logout } = useContext(AuthContext);
    const navigate = useNavigate();
    const fileRef = useRef(null);

    const [name, setName] = useState(authUser.fullName);
    const [bio, setBio] = useState(authUser.bio || "");
    const [statusMessage, setStatusMessage] = useState(authUser.statusMessage || "");
    const [newPic, setNewPic] = useState(null); // data URL for a picture picked in this session
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);

    const onPickFile = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        const problem = validateImageFile(file);
        if (problem) return toast.error(problem);
        try {
            setNewPic(await readFileAsDataURL(file));
        } catch {
            toast.error("Could not read that image");
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const found = {};
        if (name.trim().length < 2) found.fullName = "Full name must be at least 2 characters";
        if (bio.length > 160) found.bio = "Bio must be 160 characters or fewer";
        if (statusMessage.length > 80) found.statusMessage = "Status must be 80 characters or fewer";
        setErrors(found);
        if (Object.keys(found).length) return;

        setSaving(true);
        const result = await updateProfile({
            fullName: name.trim(),
            bio: bio.trim(),
            statusMessage: statusMessage.trim(),
            ...(newPic ? { profilePic: newPic } : {}),
        });
        setSaving(false);
        if (result.success) {
            setNewPic(null);
            navigate("/");
        } else if (result.errors) {
            setErrors(result.errors);
        }
    };

    const previewUser = { ...authUser, fullName: name || authUser.fullName, profilePic: newPic || authUser.profilePic };
    const dirty =
        name.trim() !== authUser.fullName || bio.trim() !== (authUser.bio || "") ||
        statusMessage.trim() !== (authUser.statusMessage || "") || Boolean(newPic);

    return (
        <div className="app-bg min-h-dvh w-full px-4 py-6 sm:py-10">
            <div className="mx-auto w-full max-w-2xl">
                <div className="mb-6 flex items-center justify-between">
                    <button className="btn-ghost" onClick={() => navigate("/")}><ArrowLeftIcon size={18} /> Back to chats</button>
                    <Logo size={32} className="hidden sm:flex" />
                </div>

                <div className="glass animate-fade-up rounded-3xl p-6 shadow-2xl sm:p-8">
                    <h1 className="text-2xl font-semibold">Profile & settings</h1>
                    <p className="mb-6 mt-1 text-sm text-soft">This is how other people see you on Connectify.</p>

                    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
                        <div className="flex items-center gap-5">
                            <button type="button" onClick={() => fileRef.current?.click()} className="group relative" aria-label="Change profile picture">
                                <Avatar user={previewUser} size={88} />
                                <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/55 opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100"><CameraIcon /></span>
                            </button>
                            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden onChange={onPickFile} />
                            <div>
                                <button type="button" className="btn-ghost" onClick={() => fileRef.current?.click()}><CameraIcon size={16} /> Change picture</button>
                                <p className="mt-1.5 text-xs text-mute">PNG, JPG, GIF or WEBP up to 5 MB.</p>
                            </div>
                        </div>

                        <Field id="fullName" label="Full name" icon={<UserIcon size={18} />} value={name} onChange={(e) => setName(e.target.value)} error={errors.fullName} disabled={saving} />

                        <Field id="statusMessage" label="Status message" placeholder="What are you up to?" maxLength={80}
                            hint={`${statusMessage.length}/80 · shown under your name`} value={statusMessage}
                            onChange={(e) => setStatusMessage(e.target.value)} error={errors.statusMessage} disabled={saving} />

                        <div>
                            <label htmlFor="bio" className="mb-1.5 block text-sm font-medium text-soft">Bio</label>
                            <textarea id="bio" rows={3} maxLength={160} className="field resize-none" placeholder="Tell people a little about yourself"
                                value={bio} onChange={(e) => setBio(e.target.value)} aria-invalid={errors.bio ? "true" : "false"} disabled={saving} />
                            <p className={`mt-1.5 text-xs ${errors.bio ? "text-danger" : "text-mute"}`}>{errors.bio || `${bio.length}/160`}</p>
                        </div>

                        <div>
                            <label htmlFor="emailRO" className="mb-1.5 block text-sm font-medium text-soft">Email</label>
                            <div className="relative">
                                <MailIcon size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
                                <input id="emailRO" className="field !pl-10 opacity-70" value={authUser.email} readOnly aria-readonly="true" />
                            </div>
                            <p className="mt-1.5 text-xs text-mute">Your email cannot be changed.</p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-5">
                            <button type="button" className="btn-ghost hover:!text-danger" onClick={() => logout()}><LogoutIcon size={16} /> Log out</button>
                            <button type="submit" className="btn-primary" disabled={saving || !dirty}>
                                {saving ? <><Spinner /> Saving…</> : "Save changes"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default ProfilePage;
