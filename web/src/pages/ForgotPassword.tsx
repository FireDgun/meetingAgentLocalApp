import { useState } from "react";
import { Link } from "react-router-dom";
import { Brain, ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";

export default function ForgotPassword() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post("/auth/forgot-password", { email });
      setSubmitted(true);
    } catch (err: any) {
      setError(err.response?.data?.detail || t("auth.somethingWentWrong"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-base px-4">
      <div className="glass-card p-8 w-full max-w-md">
        <div className="flex items-center justify-center gap-3 mb-8">
          <Brain className="w-10 h-10 text-accent" />
          <h1 className="text-3xl font-bold">{t("app.name")}</h1>
        </div>

        {submitted ? (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">✉️</span>
            </div>
            <h2 className="text-xl font-semibold">{t("auth.resetEmailSent")}</h2>
            <p className="text-gray-400 text-sm">
              {t("auth.resetEmailDescription")}
            </p>
            <Link to="/login" className="btn-primary inline-block mt-4">
              {t("auth.backToLogin")}
            </Link>
          </div>
        ) : (
          <>
            <h2 className="text-xl font-semibold text-center mb-2">{t("auth.forgotPasswordTitle")}</h2>
            <p className="text-gray-400 text-sm text-center mb-6">
              {t("auth.forgotPasswordSubtitle")}
            </p>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg mb-4 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="email"
                placeholder={t("auth.email")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                required
              />
              <button type="submit" disabled={submitting} className="btn-primary w-full disabled:opacity-50">
                {submitting ? t("auth.sending") : t("auth.sendResetLink")}
              </button>
            </form>

            <Link
              to="/login"
              className="flex items-center justify-center gap-2 text-gray-500 hover:text-white mt-6 text-sm transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              {t("auth.backToLogin")}
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
