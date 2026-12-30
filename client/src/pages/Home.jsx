import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function Home() {
    const { t } = useTranslation();
    const [query, setQuery] = useState("");
    const fileInputRef = useRef(null);
    const navigate = useNavigate();

    const handleSearch = (e) => {
        e.preventDefault();
        const trimmed = query.trim();
        if (!trimmed) return;
        navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    };

    const handlePhotoSelected = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        navigate("/identify", { state: { file } });
    };

    const steps = [
        {
            number: "01",
            title: t("home.step1Title"),
            description: t("home.step1Desc"),
            icon: (
                <svg className="w-7 h-7 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
            )
        },
        {
            number: "02",
            title: t("home.step2Title"),
            description: t("home.step2Desc"),
            icon: (
                <svg className="w-7 h-7 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
            )
        },
        {
            number: "03",
            title: t("home.step3Title"),
            description: t("home.step3Desc"),
            icon: (
                <svg className="w-7 h-7 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            )
        }
    ];

    const stats = [
        { label: t("home.statPharmacies"), value: "10+" },
        { label: t("home.statMedicines"), value: "30+" },
        { label: t("home.statHold"), value: "90 min" },
        { label: t("home.statAi"), value: "< 5s" }
    ];

    return (
        <div className="flex flex-col min-h-[calc(100vh-65px)]">
            {/* Hero Section */}
            <section className="bg-gradient-to-b from-emerald-50 via-white to-slate-50 border-b border-slate-200">
                <div className="max-w-5xl mx-auto px-6 py-20 text-center">
                    <span className="inline-block px-3 py-1 mb-4 text-xs font-semibold tracking-wide uppercase rounded-full bg-emerald-100 text-emerald-700">
                        {t("home.badge")}
                    </span>

                    <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
                        {t("home.heroTitlePrefix")}{" "}
                        <span className="text-emerald-600">{t("home.heroTitleHighlight")}</span>
                    </h1>

                    <p className="mt-4 text-lg text-slate-600 max-w-2xl mx-auto">
                        {t("home.heroSubtitle")}
                    </p>

                    {/* Search Bar + Photo Upload */}
                    <form
                        onSubmit={handleSearch}
                        className="mt-8 max-w-2xl mx-auto flex flex-col sm:flex-row gap-3"
                    >
                        <div className="flex-1 flex items-center bg-white border border-slate-300 rounded-xl px-4 py-2 shadow-sm focus-within:ring-2 focus-within:ring-emerald-500 focus-within:border-emerald-500">
                            <svg className="w-5 h-5 text-slate-400 mr-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                type="text"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder={t("home.searchPlaceholder")}
                                className="w-full py-1.5 text-slate-800 placeholder-slate-400 focus:outline-none"
                            />
                        </div>

                        <button
                            type="submit"
                            className="px-6 py-3 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition shadow-sm"
                        >
                            {t("home.searchBtn")}
                        </button>

                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="px-4 py-3 rounded-xl bg-white border border-slate-300 text-slate-700 font-medium hover:bg-slate-100 transition shadow-sm flex items-center justify-center gap-2"
                            title="Upload medicine photo"
                        >
                            <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            <span>{t("home.scanPhoto")}</span>
                        </button>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handlePhotoSelected}
                            className="hidden"
                        />
                    </form>

                    <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-sm text-slate-500">
                        <span>{t("home.quickTry")}</span>
                        {["Paracetamol", "Metformin", "Amoxicillin", "Cetirizine"].map((med) => (
                            <button
                                key={med}
                                type="button"
                                onClick={() => navigate(`/search?q=${encodeURIComponent(med)}`)}
                                className="px-3 py-1 rounded-full bg-white border border-slate-200 hover:border-emerald-400 hover:text-emerald-700 transition"
                            >
                                {med}
                            </button>
                        ))}
                    </div>
                </div>
            </section>

            {/* How It Works Section */}
            <section className="max-w-5xl mx-auto px-6 py-16 w-full">
                <div className="text-center mb-12">
                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">{t("home.howItWorksTitle")}</h2>
                    <p className="mt-2 text-slate-600">{t("home.howItWorksSubtitle")}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {steps.map((step) => (
                        <div
                            key={step.number}
                            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition"
                        >
                            <div className="flex items-center justify-between mb-4">
                                <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center">
                                    {step.icon}
                                </div>
                                <span className="text-xs font-bold text-slate-400 tracking-widest">
                                    {t("home.stepPrefix")} {step.number}
                                </span>
                            </div>
                            <h3 className="text-lg font-bold text-slate-800">{step.title}</h3>
                            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                                {step.description}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Stats Section */}
            <section className="bg-emerald-600 text-white py-12">
                <div className="max-w-5xl mx-auto px-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
                        {stats.map((stat) => (
                            <div key={stat.label} className="p-4 rounded-xl bg-emerald-700/40">
                                <div className="text-3xl font-extrabold">{stat.value}</div>
                                <div className="mt-1 text-sm text-emerald-100">{stat.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Dual CTA Section */}
            <section className="max-w-5xl mx-auto px-6 py-14 w-full">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                        <h3 className="text-lg font-bold text-slate-900">{t("home.forPatients")}</h3>
                        <p className="mt-2 text-sm text-slate-600">
                            {t("home.forPatientsDesc")}
                        </p>
                        <div className="mt-4 flex gap-3">
                            <Link
                                to="/patient/register"
                                className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
                            >
                                {t("home.patientSignUp")}
                            </Link>
                            <Link
                                to="/identify?tab=prescription"
                                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
                            >
                                {t("home.scanPrescription")}
                            </Link>
                        </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                        <h3 className="text-lg font-bold text-slate-900">{t("home.forPharmacists")}</h3>
                        <p className="mt-2 text-sm text-slate-600">
                            {t("home.forPharmacistsDesc")}
                        </p>
                        <div className="mt-4 flex gap-3">
                            <Link
                                to="/pharmacy/register"
                                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
                            >
                                {t("home.registerPharmacy")}
                            </Link>
                            <Link
                                to="/pharmacy/login"
                                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
                            >
                                {t("home.pharmacyLogin")}
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}