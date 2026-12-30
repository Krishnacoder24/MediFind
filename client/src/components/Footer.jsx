import { useTranslation } from "react-i18next";

export default function Footer() {
    const { t } = useTranslation();

    return (
        <footer className="mt-auto bg-[#121c1d] text-slate-300 py-10 px-6">
            <div className="max-w-6xl mx-auto flex flex-col gap-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-white text-lg tracking-tight">
                        Medi<span className="text-emerald-500">Find</span>
                    </span>
                    <span className="text-emerald-400 text-xs font-semibold uppercase tracking-widest">
                        {t("home.badge")}
                    </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed border-t border-slate-800 pt-4">
                    <strong className="text-slate-200">{t("home.disclaimerLabel")}</strong> {t("home.disclaimerText")}
                </p>
            </div>
        </footer>
    );
}
