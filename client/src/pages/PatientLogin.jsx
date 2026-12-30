import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../contexts/AuthContext";
import { loginPatient } from "../services/authService";

export default function PatientLogin() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { login } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!email.trim() || !password) {
            setError("Please enter both your email and password.");
            return;
        }

        setLoading(true);
        try {
            const data = await loginPatient({
                email: email.trim(),
                password
            });

            if (data?.token) {
                login(data.token, data.user);
            }
            navigate("/patient/dashboard");
        } catch (err) {
            setError(err.response?.data?.message || "Invalid email or password.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-md mx-auto px-6 py-12">
            <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm space-y-6">
                <div className="text-center space-y-1">
                    <span className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wide rounded-full bg-emerald-100 text-emerald-700">
                        {t("auth.patientPortal")}
                    </span>
                    <h1 className="text-2xl font-extrabold text-slate-900">
                        {t("auth.welcomeBack")}
                    </h1>
                    <p className="text-sm text-slate-500">
                        {t("auth.loginSubtitle")}
                    </p>
                </div>

                {error && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            {t("auth.email")}
                        </label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            {t("auth.password")}
                        </label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-sm disabled:opacity-60 transition"
                    >
                        {loading ? t("auth.signingIn") : t("auth.signIn")}
                    </button>
                </form>

                <p className="text-center text-xs text-slate-500">
                    {t("auth.newToMediFind")}{" "}
                    <Link to="/patient/register" className="font-semibold text-emerald-600 hover:underline">
                        {t("auth.createAccountLink")}
                    </Link>
                </p>
            </div>
        </div>
    );
}
