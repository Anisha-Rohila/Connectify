import { createContext, useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { io } from "socket.io-client";
import { getErrorMessage } from "../src/lib/utils";

const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";
axios.defaults.baseURL = backendUrl;

// "Remember me" keeps the token in localStorage; otherwise it lives only for the browser session.
const readToken = () => {
    try {
        return localStorage.getItem("token") || sessionStorage.getItem("token");
    } catch {
        return null;
    }
};
const storeToken = (token, remember) => {
    try {
        localStorage.removeItem("token");
        sessionStorage.removeItem("token");
        (remember ? localStorage : sessionStorage).setItem("token", token);
    } catch {
        /* storage unavailable - the session simply will not survive a reload */
    }
};
const clearToken = () => {
    try {
        localStorage.removeItem("token");
        sessionStorage.removeItem("token");
    } catch {
        /* ignore */
    }
};

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [token, setToken] = useState(readToken);
    const [authUser, setAuthUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(Boolean(readToken()));
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [socket, setSocket] = useState(null);
    const socketRef = useRef(null);

    const disconnectSocket = useCallback(() => {
        socketRef.current?.disconnect();
        socketRef.current = null;
        setSocket(null);
        setOnlineUsers([]);
    }, []);

    const logout = useCallback(
        (silent = false) => {
            clearToken();
            setToken(null);
            setAuthUser(null);
            delete axios.defaults.headers.common["token"];
            disconnectSocket();
            if (silent !== true) toast.success("Logged out successfully");
        },
        [disconnectSocket]
    );

    // Connect to the Socket.IO server, authenticated with the same JWT as the REST API
    const connectSocket = useCallback(
        (jwt) => {
            if (!jwt || socketRef.current) return;
            const newSocket = io(backendUrl, { auth: { token: jwt } });
            socketRef.current = newSocket;
            setSocket(newSocket);

            newSocket.on("getOnlineUsers", (userIds) => setOnlineUsers(userIds));
            newSocket.on("connect_error", (err) => {
                if (err?.message === "Unauthorized") logout(true);
            });
        },
        [logout]
    );

    // Check if the user is authenticated (on page load / refresh)
    const checkAuth = useCallback(
        async (jwt) => {
            axios.defaults.headers.common["token"] = jwt;
            try {
                const { data } = await axios.get("/api/auth/check");
                if (data.success) {
                    setAuthUser(data.user);
                    connectSocket(jwt);
                }
            } catch (error) {
                // 401 = expired / invalid token. Any other error (server down) keeps the stored token.
                if (error?.response?.status === 401) logout(true);
            } finally {
                setAuthLoading(false);
            }
        },
        [connectSocket, logout]
    );

    useEffect(() => {
        const stored = readToken();
        if (stored) checkAuth(stored);
    }, [checkAuth]);

    // Any 401 coming back from a protected endpoint ends the session.
    useEffect(() => {
        const id = axios.interceptors.response.use(
            (r) => r,
            (error) => {
                const url = error?.config?.url || "";
                const isCredentialCall = url.includes("/api/auth/login") || url.includes("/api/auth/signup");
                if (error?.response?.status === 401 && !isCredentialCall && axios.defaults.headers.common["token"]) {
                    toast.error("Your session has expired. Please log in again.");
                    logout(true);
                }
                return Promise.reject(error);
            }
        );
        return () => axios.interceptors.response.eject(id);
    }, [logout]);

    // Login / signup. Returns { success, message, errors } so forms can show field-level errors.
    const login = async (state, credentials) => {
        try {
            const { rememberMe = false, ...body } = credentials;
            const { data } = await axios.post(`/api/auth/${state}`, { ...body, rememberMe });
            if (data.success) {
                axios.defaults.headers.common["token"] = data.token;
                storeToken(data.token, rememberMe);
                setToken(data.token);
                setAuthUser(data.userData);
                connectSocket(data.token);
                if (data.warning) toast(data.warning, { icon: "⚠️", duration: 6000 });
                else toast.success(data.message);
            }
            return { success: Boolean(data.success), message: data.message };
        } catch (error) {
            const message = getErrorMessage(error);
            toast.error(message);
            return { success: false, message, errors: error?.response?.data?.errors };
        }
    };

    // Update profile (name, bio, status message, picture)
    const updateProfile = async (body) => {
        try {
            const { data } = await axios.put("/api/auth/update-profile", body);
            if (data.success) {
                setAuthUser(data.user);
                toast.success(data.message || "Profile updated successfully");
                return { success: true };
            }
            return { success: false };
        } catch (error) {
            const message = getErrorMessage(error);
            toast.error(message);
            return { success: false, message, errors: error?.response?.data?.errors };
        }
    };

    const value = {
        axios,
        token,
        authUser,
        authLoading,
        onlineUsers,
        socket,
        login,
        logout,
        updateProfile,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
