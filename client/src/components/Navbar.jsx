import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../contexts/AuthContext";
import { SUPPORTED_LANGUAGES } from "../i18n";

export default function Navbar() {
    const navigate = useNavigate();
    const location = useLocation();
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

    const linkClass = (path) =>
        `relative py-1 text-sm font-medium transition ${
            location.pathname === path
                ? "text-emerald-600 font-semibold after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-full after:h-0.5 after:bg-emerald-600"
                : "text-[#111111] hover:text-emerald-600"
        }`;

    const navLinks = (
        <>
            {!token && (
                <>
                    <Link to="/" onClick={() => setMenuOpen(false)} className={linkClass("/")}>{t("nav.home")}</Link>
                    <Link to="/search" onClick={() => setMenuOpen(false)} className={linkClass("/search")}>{t("nav.search")}</Link>
                    <Link to="/identify" onClick={() => setMenuOpen(false)} className={linkClass("/identify")}>{t("nav.photoScan")}</Link>
                    <Link to="/interactions" onClick={() => setMenuOpen(false)} className={linkClass("/interactions")}>{t("nav.interactions")}</Link>
                </>
            )}

            {token && role === "patient" && (
                <>
                    <Link to="/patient/dashboard" onClick={() => setMenuOpen(false)} className={linkClass("/patient/dashboard")}>{t("nav.dashboard")}</Link>
                    <Link to="/search" onClick={() => setMenuOpen(false)} className={linkClass("/search")}>{t("nav.search")}</Link>
                    <Link to="/identify" onClick={() => setMenuOpen(false)} className={linkClass("/identify")}>{t("nav.photoScan")}</Link>
                    <Link to="/patient/history" onClick={() => setMenuOpen(false)} className={linkClass("/patient/history")}>{t("nav.history")}</Link>
                    <Link to="/alerts" onClick={() => setMenuOpen(false)} className={linkClass("/alerts")}>{t("nav.alerts")}</Link>
                </>
            )}

            {token && role === "pharmacist" && (
                <>
                    <Link to="/pharmacy/dashboard" onClick={() => setMenuOpen(false)} className={linkClass("/pharmacy/dashboard")}>{t("nav.dashboard")}</Link>
                    <Link to="/pharmacy/inventory" onClick={() => setMenuOpen(false)} className={linkClass("/pharmacy/inventory")}>{t("nav.inventory")}</Link>
                    <Link to="/pharmacy/heatmap" onClick={() => setMenuOpen(false)} className={linkClass("/pharmacy/heatmap")}>{t("nav.heatmap")}</Link>
                    <Link to="/pharmacy/analytics" onClick={() => setMenuOpen(false)} className={linkClass("/pharmacy/analytics")}>{t("nav.analytics")}</Link>
                    <Link to="/alerts" onClick={() => setMenuOpen(false)} className={linkClass("/alerts")}>{t("nav.alerts")}</Link>
                </>
            )}

            {token && role === "admin" && (
                <>
                    <Link to="/admin/dashboard" onClick={() => setMenuOpen(false)} className={linkClass("/admin/dashboard")}>Admin Panel</Link>
                    <Link to="/patient/dashboard" onClick={() => setMenuOpen(false)} className={linkClass("/patient/dashboard")}>Patient View</Link>
                    <Link to="/pharmacy/dashboard" onClick={() => setMenuOpen(false)} className={linkClass("/pharmacy/dashboard")}>Pharmacy View</Link>
                    <Link to="/alerts" onClick={() => setMenuOpen(false)} className={linkClass("/alerts")}>{t("nav.alerts")}</Link>
                </>
            )}
        </>
    );

    return (
        <header className="sticky top-0 z-30 shadow-sm overflow-x-hidden">
            {/* Aesthetic Top Utility Bar */}
            <div className="bg-emerald-700 text-white text-[11px] sm:text-xs py-2 px-3 sm:px-6">
                <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 text-emerald-50 min-w-0 truncate">
                        <span className="truncate">● 24/7 Real-Time Stock</span>
                        <span className="hidden sm:inline">· Rural &amp; Urban India</span>
                    </div>

                    <select
                        value={i18n.language}
                        onChange={handleLanguageChange}
                        aria-label="Select language"
                        className="px-2 sm:px-2.5 py-1 rounded bg-emerald-800 border border-emerald-500/50 text-white text-[11px] sm:text-xs font-semibold focus:outline-none shrink-0"
                    >
                        {SUPPORTED_LANGUAGES.map((lang) => (
                            <option key={lang.code} value={lang.code} className="text-slate-900 bg-white">
                                {lang.label} — {lang.name}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Aesthetic Main Header */}
            <nav className="bg-white border-b border-slate-100 px-4 sm:px-6 py-4">
                <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
                    <Link to="/" className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-[#111111] shrink-0">
                        <span className="w-8 h-8 rounded bg-emerald-600 text-white flex items-center justify-center text-base font-bold">
                            ✚
                        </span>
                        <span>
                            Medi<span className="text-emerald-600">Find</span>
                        </span>
                    </Link>

                    {/* Desktop Nav */}
                    <div className="hidden lg:flex items-center gap-6">
                        {navLinks}
                    </div>

                    {/* Right Primary CTA */}
                    <div className="hidden lg:flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={() => window.dispatchEvent(new Event("open-care-assistant"))}
                            className="px-3.5 py-2 rounded-full bg-[#111111] hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-2 shadow-sm transition"
                        >
                            <span className="w-2 h-2 rounded-full bg-[#65d01e] animate-pulse" />
                            <svg className="w-3.5 h-3.5 text-emerald-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                            </svg>
                            <span>Care Assistant</span>
                        </button>
                        {!token ? (
                            <>
                                <Link
                                    to="/patient/login"
                                    className="px-4 py-2 rounded border-2 border-emerald-600 text-[#111111] hover:bg-emerald-600 hover:text-white text-xs font-semibold uppercase tracking-wider transition"
                                >
                                    {t("nav.patientLogin")}
                                </Link>
                                <Link
                                    to="/pharmacy/login"
                                    className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold uppercase tracking-wider transition"
                                >
                                    {t("nav.pharmacyLogin")}
                                </Link>
                            </>
                        ) : (
                            <button
                                onClick={handleLogout}
                                className="px-4 py-2 rounded border-2 border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold uppercase tracking-wider transition"
                            >
                                {t("nav.logout")}
                            </button>
                        )}
                    </div>

                    {/* Mobile Controls */}
                    <div className="lg:hidden flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => window.dispatchEvent(new Event("open-care-assistant"))}
                            className="px-3 py-1.5 rounded-full bg-[#111111] text-white text-xs font-semibold flex items-center gap-1.5"
                        >
                            <span className="w-2 h-2 rounded-full bg-[#65d01e]" />
                            <span>Care Assistant</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setMenuOpen((o) => !o)}
                            aria-label="Toggle menu"
                            className="p-2 rounded border border-slate-200 text-[#111111] hover:bg-slate-50"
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
                    <div className="lg:hidden mt-4 pt-4 border-t border-slate-100 flex flex-col gap-3">
                        {navLinks}
                        <div className="pt-2 flex flex-wrap gap-2">
                            {!token ? (
                                <>
                                    <Link
                                        to="/patient/login"
                                        onClick={() => setMenuOpen(false)}
                                        className="px-4 py-2 rounded border-2 border-emerald-600 text-[#111111] text-xs font-semibold uppercase tracking-wider"
                                    >
                                        {t("nav.patientLogin")}
                                    </Link>
                                    <Link
                                        to="/pharmacy/login"
                                        onClick={() => setMenuOpen(false)}
                                        className="px-4 py-2 rounded bg-emerald-600 text-white text-xs font-semibold uppercase tracking-wider"
                                    >
                                        {t("nav.pharmacyLogin")}
                                    </Link>
                                </>
                            ) : (
                                <button
                                    onClick={handleLogout}
                                    className="px-4 py-2 rounded bg-red-50 text-red-600 text-xs font-semibold uppercase tracking-wider"
                                >
                                    {t("nav.logout")}
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </nav>
        </header>
    );
}
