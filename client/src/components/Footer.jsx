import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function Footer() {
    const { t } = useTranslation();

    return (
        <footer className="mt-auto bg-[#0f171a] text-slate-300 border-t border-slate-800">
            <div className="max-w-6xl mx-auto px-6 py-12 space-y-10">
                {/* Main 4-Column Footer Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
                    {/* Brand & Summary */}
                    <div className="space-y-3">
                        <Link to="/" className="inline-flex items-center gap-2 font-extrabold text-white text-xl tracking-tight">
                            <span className="w-7 h-7 rounded bg-emerald-600 text-white flex items-center justify-center text-sm font-bold">
                                ✚
                            </span>
                            <span>
                                Medi<span className="text-emerald-400">Find</span>
                            </span>
                        </Link>
                        <p className="text-xs text-slate-400 leading-relaxed">
                            Real-time medicine availability across local pharmacies. Search stock, scan prescriptions, check interactions, and reserve pickup holds.
                        </p>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            {t("home.badge")}
                        </span>
                    </div>

                    {/* For Patients */}
                    <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                            For Patients
                        </h4>
                        <ul className="space-y-2 text-xs text-slate-400">
                            <li>
                                <Link to="/search" className="hover:text-emerald-400 transition">
                                    Search Medicines
                                </Link>
                            </li>
                            <li>
                                <Link to="/identify" className="hover:text-emerald-400 transition">
                                    Photo &amp; Prescription Scan
                                </Link>
                            </li>
                            <li>
                                <Link to="/interactions" className="hover:text-emerald-400 transition">
                                    Drug Interaction Checker
                                </Link>
                            </li>
                            <li>
                                <Link to="/patient/login" className="hover:text-emerald-400 transition">
                                    Patient Login
                                </Link>
                            </li>
                            <li>
                                <Link to="/patient/register" className="hover:text-emerald-400 transition">
                                    Create Patient Account
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* For Pharmacies & Admin */}
                    <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                            For Pharmacies
                        </h4>
                        <ul className="space-y-2 text-xs text-slate-400">
                            <li>
                                <Link to="/pharmacy/register" className="hover:text-emerald-400 transition">
                                    Register Your Pharmacy
                                </Link>
                            </li>
                            <li>
                                <Link to="/pharmacy/login" className="hover:text-emerald-400 transition">
                                    Pharmacy Dashboard Login
                                </Link>
                            </li>
                            <li>
                                <Link to="/admin/login" className="hover:text-emerald-400 transition">
                                    Admin Verification Portal
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Contact & Support */}
                    <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                            Support &amp; Contact
                        </h4>
                        <ul className="space-y-2.5 text-xs text-slate-400">
                            <li className="flex items-start gap-2">
                                <span className="text-emerald-400 shrink-0">Email:</span>
                                <a href="mailto:support@medifind.in" className="hover:text-white transition break-all">
                                    support@medifind.in
                                </a>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-emerald-400 shrink-0">Helpline:</span>
                                <span>+91 79-4000-0000 (Mon–Sat, 9 AM–8 PM)</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="text-emerald-400 shrink-0">Region:</span>
                                <span>Ahmedabad, Gujarat, India</span>
                            </li>
                            <li className="pt-1">
                                <span className="inline-block px-2.5 py-1 rounded bg-red-950/60 border border-red-800/60 text-red-200 text-[11px] font-semibold">
                                    Medical Emergency? Call 108 / 112
                                </span>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* Medical Disclaimer + Bottom Copyright Bar */}
                <div className="border-t border-slate-800 pt-6 space-y-4">
                    <p className="text-xs text-slate-400 leading-relaxed">
                        <strong className="text-slate-200">{t("home.disclaimerLabel")}</strong> {t("home.disclaimerText")}
                    </p>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span>© {new Date().getFullYear()} MediFind. All rights reserved.</span>
                        <span>Built for fast, reliable local medicine discovery.</span>
                    </div>
                </div>
            </div>
        </footer>
    );
}
