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
        <div className="flex flex-col">
            {/* Mobile-Pharmacy-Inspired Hero Section */}
            <section className="bg-gradient-to-br from-[#ecf7ea] via-[#f6fbf5] to-[#e9f5f7] border-b border-slate-100">
                <div className="max-w-6xl mx-auto px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                    <div className="lg:col-span-7 space-y-5">
                        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white shadow-sm border border-lime-200 text-xs font-semibold text-[#15803d]">
                            <span className="w-2 h-2 rounded-full bg-[#65d01e] animate-pulse" />
                            {t("home.badge")}
                        </span>

                        <h1 className="text-4xl sm:text-5xl font-bold text-[#111111] leading-tight">
                            {t("home.heroTitlePrefix")}{" "}
                            <span className="text-[#16a34a] italic">{t("home.heroTitleHighlight")}</span>
                        </h1>

                        <p className="text-base text-[#555555] max-w-xl leading-relaxed">
                            {t("home.heroSubtitle")}
                        </p>

                        {/* Pill Search Bar (from Mobile Pharmacy UI) */}
                        <form
                            onSubmit={handleSearch}
                            className="w-full max-w-xl flex items-center bg-white rounded-full p-1.5 pl-3.5 sm:pl-5 shadow-[0_12px_32px_rgba(0,0,0,0.07)] border border-slate-100 overflow-hidden"
                        >
                            <svg className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 mr-2 sm:mr-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                type="text"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder={t("home.searchPlaceholder")}
                                className="flex-1 min-w-0 pr-2.5 py-2 text-sm text-[#111111] placeholder-slate-400 focus:outline-none bg-transparent truncate"
                            />
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                title={t("home.scanPhoto")}
                                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#111827] hover:bg-slate-800 text-white flex items-center justify-center mr-1 sm:mr-1.5 transition shrink-0"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                            </button>
                            <button
                                type="submit"
                                className="px-3.5 sm:px-5 py-2.5 rounded-full bg-[#65d01e] hover:bg-[#57ba16] text-[#0f172a] text-xs font-bold uppercase tracking-wider transition shrink-0"
                            >
                                {t("home.searchBtn")}
                            </button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handlePhotoSelected}
                                className="hidden"
                            />
                        </form>

                        {/* Category / Quick Try Chips */}
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                            <span className="text-slate-500 mr-1">{t("home.quickTry")}</span>
                            {["Paracetamol", "Metformin", "Amoxicillin", "Cetirizine"].map((med, i) => (
                                <button
                                    key={med}
                                    type="button"
                                    onClick={() => navigate(`/search?q=${encodeURIComponent(med)}`)}
                                    className={`px-4 py-1.5 rounded-full font-semibold transition ${
                                        i === 0
                                            ? "bg-[#65d01e] text-[#0f172a] shadow-sm"
                                            : "bg-white text-slate-700 border border-slate-200 hover:border-[#65d01e]"
                                    }`}
                                >
                                    {med}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Right Frosted Quick-Action Card */}
                    <div className="lg:col-span-5">
                        <div className="bg-white/90 backdrop-blur rounded-3xl p-7 shadow-[0_20px_50px_rgba(0,0,0,0.08)] border border-white space-y-5">
                            <div>
                                <h2 className="text-2xl font-bold text-[#111111]">
                                    {t("home.scanPhoto")} &amp; {t("home.scanPrescription")}
                                </h2>
                                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                    Snap a medicine strip or doctor&apos;s prescription to check nearby pharmacy stock in seconds.
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <Link
                                    to="/identify"
                                    className="p-4 rounded-2xl bg-[#f5fbf3] border border-lime-200 hover:border-[#65d01e] transition text-center space-y-1.5"
                                >
                                    <div className="w-10 h-10 mx-auto rounded-full bg-[#65d01e] text-[#0f172a] flex items-center justify-center">
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                                        </svg>
                                    </div>
                                    <p className="text-xs font-bold text-slate-900">{t("home.scanPhoto")}</p>
                                </Link>
                                <Link
                                    to="/identify?tab=prescription"
                                    className="p-4 rounded-2xl bg-[#eef8fa] border border-emerald-200 hover:border-emerald-600 transition text-center space-y-1.5"
                                >
                                    <div className="w-10 h-10 mx-auto rounded-full bg-emerald-600 text-white flex items-center justify-center">
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                        </svg>
                                    </div>
                                    <p className="text-xs font-bold text-slate-900">{t("home.scanPrescription")}</p>
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* How It Works Section */}
            <section className="max-w-6xl mx-auto px-6 py-20 w-full">
                <div className="text-center mb-12">
                    <span className="text-xs font-semibold uppercase tracking-[2px] text-slate-600">
                        WHY CHOOSE MEDIFIND
                    </span>
                    <h2 className="text-3xl font-bold text-[#111111] mt-2">{t("home.howItWorksTitle")}</h2>
                    <p className="mt-2 text-sm text-[#666666]">{t("home.howItWorksSubtitle")}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {steps.map((step) => (
                        <div
                            key={step.number}
                            className="bg-white rounded-md border border-slate-100 p-7 shadow-[0_6px_24px_rgba(0,0,0,0.05)] hover:shadow-[0_10px_30px_rgba(19,162,183,0.12)] transition"
                        >
                            <div className="flex items-center justify-between mb-5">
                                <div className="w-12 h-12 rounded-md bg-emerald-50 flex items-center justify-center">
                                    {step.icon}
                                </div>
                                <span className="text-xs font-semibold text-slate-600 tracking-[2px]">
                                    {t("home.stepPrefix")} {step.number}
                                </span>
                            </div>
                            <h3 className="text-lg font-bold text-[#111111]">{step.title}</h3>
                            <p className="mt-2 text-sm text-[#666666] leading-relaxed">
                                {step.description}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Aesthetic Dark-Teal Stats Section */}
            <section className="bg-emerald-700 text-white py-14">
                <div className="max-w-6xl mx-auto px-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
                        {stats.map((stat) => (
                            <div key={stat.label} className="p-5 rounded-md bg-emerald-800/60 border border-emerald-600/30">
                                <div className="text-3xl font-extrabold text-white">{stat.value}</div>
                                <div className="mt-1 text-xs uppercase tracking-wider text-emerald-100">{stat.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Dual CTA Section */}
            <section className="max-w-6xl mx-auto px-6 py-16 w-full">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white border border-slate-100 rounded-md p-7 shadow-[0_6px_24px_rgba(0,0,0,0.05)]">
                        <h3 className="text-xl font-bold text-[#111111]">{t("home.forPatients")}</h3>
                        <p className="mt-2 text-sm text-[#666666]">
                            {t("home.forPatientsDesc")}
                        </p>
                        <div className="mt-5 flex flex-col sm:flex-row gap-3">
                            <Link
                                to="/patient/register"
                                className="px-5 py-2.5 rounded bg-emerald-700 text-white text-xs font-semibold uppercase tracking-wider text-center hover:bg-emerald-800 transition"
                            >
                                {t("home.patientSignUp")}
                            </Link>
                            <Link
                                to="/identify?tab=prescription"
                                className="px-5 py-2.5 rounded border-2 border-emerald-600 text-[#111111] text-xs font-semibold uppercase tracking-wider text-center hover:bg-emerald-50 transition"
                            >
                                {t("home.scanPrescription")}
                            </Link>
                        </div>
                    </div>

                    <div className="bg-white border border-slate-100 rounded-md p-7 shadow-[0_6px_24px_rgba(0,0,0,0.05)]">
                        <h3 className="text-xl font-bold text-[#111111]">{t("home.forPharmacists")}</h3>
                        <p className="mt-2 text-sm text-[#666666]">
                            {t("home.forPharmacistsDesc")}
                        </p>
                        <div className="mt-5 flex flex-col sm:flex-row gap-3">
                            <Link
                                to="/pharmacy/register"
                                className="px-5 py-2.5 rounded bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider text-center hover:bg-slate-800 transition"
                            >
                                {t("home.registerPharmacy")}
                            </Link>
                            <Link
                                to="/pharmacy/login"
                                className="px-5 py-2.5 rounded border-2 border-emerald-600 text-[#111111] text-xs font-semibold uppercase tracking-wider text-center hover:bg-emerald-50 transition"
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
