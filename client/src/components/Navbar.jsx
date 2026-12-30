import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../contexts/AuthContext";
import { SUPPORTED_LANGUAGES } from "../i18n";

export default function Navbar() {
    const navigate = useNavigate();
    const { token, role, logout } = useAuth();
    const { t, i18n } = useTranslation();
    const [menuOpen, setMenuOpen] = useState(false);

    const handleLogout = () => {
        logout();
        setMenuOpen(false);
        navigate("/");
    };

    const handleLanguageChange = (e) => {
        const code = e.target.value;
        i18n.changeLanguage(code);
        localStorage.setItem("medifind_lang", code);
    };

    const navLinks = (
        <>
            <Link to="/" onClick={() => setMenuOpen(false)} className="hover:text-emerald-600">{t("nav.home")}</Link>
            <Link to="/search" onClick={() => setMenuOpen(false)} className="hover:text-emerald-600">{t("nav.search")}</Link>
            <Link to="/identify" onClick={() => setMenuOpen(false)} className="hover:text-emerald-600">{t("nav.photoScan")}</Link>
            <Link to="/interactions" onClick={() => setMenuOpen(false)} className="hover:text-emerald-600">{t("nav.interactions")}</Link>

            {!token && (
                <>
                    <Link to="/patient/login" onClick={() => setMenuOpen(false)} className="hover:text-emerald-600">{t("nav.patientLogin")}</Link>
                    <Link to="/pharmacy/login" onClick={() => setMenuOpen(false)} className="hover:text-emerald-600">{t("nav.pharmacyLogin")}</Link>
                </>
            )}

            {token && role === "patient" && (
                <>
                    <Link to="/patient/dashboard" onClick={() => setMenuOpen(false)} className="hover:text-emerald-600">{t("nav.dashboard")}</Link>
                    <Link to="/patient/history" onClick={() => setMenuOpen(false)} className="hover:text-emerald-600">{t("nav.history")}</Link>
                    <Link to="/alerts" onClick={() => setMenuOpen(false)} className="hover:text-emerald-600">{t("nav.alerts")}</Link>
                </>
            )}

            {token && role === "pharmacist" && (
                <>
                    <Link to="/pharmacy/dashboard" onClick={() => setMenuOpen(false)} className="hover:text-emerald-600">{t("nav.dashboard")}</Link>
                    <Link to="/pharmacy/inventory" onClick={() => setMenuOpen(false)} className="hover:text-emerald-600">{t("nav.inventory")}</Link>
                    <Link to="/pharmacy/heatmap" onClick={() => setMenuOpen(false)} className="hover:text-emerald-600">{t("nav.heatmap")}</Link>
                    <Link to="/pharmacy/analytics" onClick={() => setMenuOpen(false)} className="hover:text-emerald-600">{t("nav.analytics")}</Link>
                    <Link to="/alerts" onClick={() => setMenuOpen(false)} className="hover:text-emerald-600">{t("nav.alerts")}</Link>
                </>
            )}
        </>
    );

    return (
        <nav className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5">
            <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
                <Link to="/" className="text-xl font-bold text-emerald-600 shrink-0">
                    MediFind
                </Link>

                {/* Desktop Nav */}
                <div className="hidden md:flex flex-wrap items-center gap-4 text-sm font-medium text-slate-700">
                    {navLinks}

                    <select
                        value={i18n.language}
                        onChange={handleLanguageChange}
                        aria-label="Select language"
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                        {SUPPORTED_LANGUAGES.map((lang) => (
                            <option key={lang.code} value={lang.code}>
                                {lang.label} — {lang.name}
                            </option>
                        ))}
                    </select>

                    {token && (
                        <button
                            onClick={handleLogout}
                            className="px-3 py-1.5 rounded bg-red-50 text-red-600 hover:bg-red-100"
                        >
                            {t("nav.logout")}
                        </button>
                    )}
                </div>

                {/* Mobile Controls */}
                <div className="flex md:hidden items-center gap-2">
                    <select
                        value={i18n.language}
                        onChange={handleLanguageChange}
                        aria-label="Select language"
                        className="px-2 py-1 rounded-lg border border-slate-300 bg-slate-50 text-xs font-bold text-slate-700"
                    >
                        {SUPPORTED_LANGUAGES.map((lang) => (
                            <option key={lang.code} value={lang.code}>
                                {lang.label}
                            </option>
                        ))}
                    </select>

                    <button
                        type="button"
                        onClick={() => setMenuOpen((o) => !o)}
                        aria-label="Toggle menu"
                        className="p-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            {menuOpen ? (
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            ) : (
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                            )}
                        </svg>
                    </button>
                </div>
            </div>

            {/* Mobile Dropdown */}
            {menuOpen && (
                <div className="md:hidden mt-3 pt-3 border-t border-slate-100 flex flex-col gap-3 text-sm font-medium text-slate-700">
                    {navLinks}
                    {token && (
                        <button
                            onClick={handleLogout}
                            className="w-fit px-3 py-1.5 rounded bg-red-50 text-red-600 hover:bg-red-100"
                        >
                            {t("nav.logout")}
                        </button>
                    )}
                </div>
            )}
        </nav>
    );
}
