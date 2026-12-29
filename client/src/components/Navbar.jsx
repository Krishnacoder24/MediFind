import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function Navbar() {
    const navigate = useNavigate();
    const { token, role, logout } = useAuth();

    const handleLogout = () => {
        logout();
        navigate("/");
    };

    return (
        <nav className="bg-white border-b border-slate-200 px-6 py-4">
            <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
                <Link to="/" className="text-xl font-bold text-emerald-600">
                    MediFind
                </Link>

                <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-slate-700">
                    <Link to="/" className="hover:text-emerald-600">Home</Link>
                    <Link to="/search" className="hover:text-emerald-600">Search</Link>
                    <Link to="/identify" className="hover:text-emerald-600">Photo / Rx Scan</Link>
                    <Link to="/interactions" className="hover:text-emerald-600">Interactions</Link>

                    {!token && (
                        <>
                            <Link to="/patient/login" className="hover:text-emerald-600">Patient Login</Link>
                            <Link to="/pharmacy/login" className="hover:text-emerald-600">Pharmacy Login</Link>
                        </>
                    )}

                    {token && role === "patient" && (
                        <>
                            <Link to="/patient/dashboard" className="hover:text-emerald-600">Dashboard</Link>
                            <Link to="/patient/history" className="hover:text-emerald-600">History</Link>
                            <Link to="/alerts" className="hover:text-emerald-600">Alerts</Link>
                        </>
                    )}

                    {token && role === "pharmacist" && (
                        <>
                            <Link to="/pharmacy/dashboard" className="hover:text-emerald-600">Dashboard</Link>
                            <Link to="/pharmacy/inventory" className="hover:text-emerald-600">Inventory</Link>
                            <Link to="/pharmacy/heatmap" className="hover:text-emerald-600">Heatmap</Link>
                            <Link to="/alerts" className="hover:text-emerald-600">Alerts</Link>
                        </>
                    )}

                    {token && (
                        <button
                            onClick={handleLogout}
                            className="px-3 py-1.5 rounded bg-red-50 text-red-600 hover:bg-red-100"
                        >
                            Logout
                        </button>
                    )}
                </div>
            </div>
        </nav>
    );
}