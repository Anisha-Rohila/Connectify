import { useContext } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthContext } from "../context/AuthContext";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import ProfilePage from "./pages/ProfilePage";
import { FullScreenLoader } from "./components/Feedback";

const toastOptions = {
    duration: 3500,
    style: {
        background: "#15151d",
        color: "#f4f4f8",
        border: "1px solid rgba(139,92,246,0.3)",
        borderRadius: "14px",
        fontSize: "0.9rem",
        boxShadow: "0 10px 30px -10px rgba(0,0,0,0.6)",
    },
    success: { iconTheme: { primary: "#8b5cf6", secondary: "#fff" } },
    error: { iconTheme: { primary: "#f87171", secondary: "#15151d" } },
};

const App = () => {
    const { authUser, authLoading } = useContext(AuthContext);

    return (
        <div className="app-bg h-full min-h-dvh w-full">
            <Toaster position="top-right" toastOptions={toastOptions} />
            {authLoading ? (
                <FullScreenLoader />
            ) : (
                <Routes>
                    <Route path="/" element={authUser ? <HomePage /> : <Navigate to="/login" replace />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/signup" element={<SignupPage />} />
                    <Route path="/profile" element={authUser ? <ProfilePage /> : <Navigate to="/login" replace />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            )}
        </div>
    );
};

export default App;
