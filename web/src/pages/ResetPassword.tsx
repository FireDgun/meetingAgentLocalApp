import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Brain, Eye, EyeOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";

export default function ResetPassword() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError(t("auth.passwordsDontMatch"));
      return;
    }

    if (password.length < 6) {
      setError(t("auth.passwordTooShort"));
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/auth/reset-password", { token, new_password: password });
      setSubmitted(true);
    } catch (err: any) {
      setError(err.response?.data?.detail || t("auth.somethingWentWrong"));
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-base px-4">
        <div className="glass-card p-8 w-full max-w-md text-center">
          <p className="text-red-400 mb-4">{t("auth.invalidResetLink")}</p>
          <Link to="/forgot-password" className="text-accent hover:text-accent-light">
            {t("auth.requestPasswordReset")}
          </Link>
        </div>
      </div>
    );
  }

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
              <span className="text-3xl">✅</span>
            </div>
            <h2 className="text-xl font-semibold">{t("auth.passwordReset")}</h2>
            <p className="text-gray-400 text-sm">{t("auth.passwordResetDescription")}</p>
            <Link to="/login" className="btn-primary inline-block mt-4">
              {t("auth.signIn")}
            </Link>
          </div>
        ) : (
          <>
            <h2 className="text-xl font-semibold text-center mb-6">{t("auth.setNewPassword")}</h2>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg mb-4 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder={t("auth.newPassword")}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pe-12"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <input
                type="password"
                placeholder={t("auth.confirmPassword")}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input-field"
                required
                minLength={6}
              />
              <button type="submit" disabled={submitting} className="btn-primary w-full disabled:opacity-50">
                {submitting ? "..." : t("auth.resetPassword")}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
