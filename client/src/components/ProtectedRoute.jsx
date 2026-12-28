import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function ProtectedRoute({ children, allowedRole }) {
    const { token, role } = useAuth();

    // Not logged in -> send to the appropriate login page
    if (!token) {
        const loginPath = allowedRole === "pharmacist" ? "/pharmacy/login" : "/patient/login";
        return <Navigate to={loginPath} replace />;
    }

    // Logged in with the wrong role -> send to home
    if (allowedRole && role !== allowedRole) {
        return <Navigate to="/" replace />;
    }

    return children;
}