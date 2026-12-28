import { createContext, useContext, useEffect, useState } from "react";
import { getMe } from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [token, setToken] = useState(() => localStorage.getItem("token") || null);
    const [role, setRole] = useState(() => localStorage.getItem("role") || null);
    const [user, setUser] = useState(() => {
        try {
            const raw = localStorage.getItem("user");
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    });

    useEffect(() => {
        if (!token || user) return;
        let active = true;
        getMe()
            .then((data) => {
                if (active && data?.user) {
                    setUser(data.user);
                    localStorage.setItem("user", JSON.stringify(data.user));
                }
            })
            .catch(() => {
                // Token invalid/expired; api interceptor handles 401
            });
        return () => {
            active = false;
        };
    }, [token, user]);

    const login = (nextToken, nextUser) => {
        const nextRole = nextUser?.role || localStorage.getItem("role") || null;
        if (nextToken) localStorage.setItem("token", nextToken);
        if (nextRole) localStorage.setItem("role", nextRole);
        if (nextUser) localStorage.setItem("user", JSON.stringify(nextUser));
        setToken(nextToken);
        setUser(nextUser || null);
        setRole(nextRole);
    };

    const logout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        localStorage.removeItem("user");
        setToken(null);
        setUser(null);
        setRole(null);
    };

    return (
        <AuthContext.Provider value={{ token, user, role, isAuthenticated: Boolean(token), login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error("useAuth must be used inside an AuthProvider");
    }
    return ctx;
}
