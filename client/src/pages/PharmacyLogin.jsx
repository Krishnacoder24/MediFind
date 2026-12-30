import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../contexts/AuthContext";
import { loginPharmacy } from "../services/authService";

export default function PharmacyLogin() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { login } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isPending, setIsPending] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setIsPending(false);

        if (!email.trim() || !password) {
            setError("Please enter both your email and password.");
            return;
        }

        setLoading(true);
        try {
            const data = await loginPharmacy({
                email: email.trim(),
                password
            });

            if (data?.token) {
                login(data.token, data.user);
                navigate("/pharmacy/dashboard");
            }
        } catch (err) {
            if (err.response?.status === 403) {
                setIsPending(true);
                setError("Account pending verification. An admin must approve your pharmacy before you can sign in.");
            } else {
                setError(err.response?.data?.message || "Invalid email or password.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-md mx-auto px-6 py-12">
            <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm space-y-6">
                <div className="text-center space-y-1">
                    <span className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wide rounded-full bg-emerald-100 text-emerald-700">
                        Pharmacy Partner Portal
                    </span>
                    <h1 className="text-2xl font-extrabold text-slate-900">
                        {t("pharmacy.loginTitle")}
                    </h1>
                    <p className="text-sm text-slate-500">
                        {t("pharmacy.loginSubtitle")}
                    </p>
                </div>

                {error && (
                    <div
                        className={`p-3.5 rounded-xl border text-sm ${
                            isPending
                                ? "bg-amber-50 border-amber-200 text-amber-900 font-medium"
                                : "bg-red-50 border-red-200 text-red-700"
                        }`}
                    >
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Email Address
                        </label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="pharmacy@example.com"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Password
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
                    New pharmacy partner?{" "}
                    <Link to="/pharmacy/register" className="font-semibold text-emerald-600 hover:underline">
                        Register your pharmacy
                    </Link>
                </p>
            </div>
        </div>
    );
}
