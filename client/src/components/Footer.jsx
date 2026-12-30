import { useTranslation } from "react-i18next";

export default function Footer() {
    const { t } = useTranslation();

    return (
        <footer className="mt-auto bg-slate-900 text-slate-300 py-8 px-6">
            <div className="max-w-6xl mx-auto flex flex-col gap-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-white text-base">MediFind</span>
                    <span className="text-slate-400 text-xs sm:text-sm">
                        {t("home.badge")}
                    </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed border-t border-slate-800 pt-3">
                    <strong>{t("home.disclaimerLabel")}</strong> {t("home.disclaimerText")}
                </p>
            </div>
        </footer>
    );
}
