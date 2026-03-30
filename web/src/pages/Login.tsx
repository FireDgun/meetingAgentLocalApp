import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Brain, Eye, EyeOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import LanguageSwitcher from "@/components/LanguageSwitcher";

export default function Login() {
  const { t } = useTranslation();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (isRegister) {
        await register(email, password, fullName, companyName);
      } else {
        await login(email, password);
      }
      navigate("/");
    } catch (err: any) {
      setError(err.response?.data?.detail || t("auth.somethingWentWrong"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-base px-4">
      <div className="absolute top-4 end-4">
        <LanguageSwitcher />
      </div>
      <div className="glass-card p-8 w-full max-w-md">
        <div className="flex items-center justify-center gap-3 mb-8">
          <Brain className="w-10 h-10 text-accent" />
          <h1 className="text-3xl font-bold">{t("app.name")}</h1>
        </div>

        <h2 className="text-xl font-semibold text-center mb-6">
          {isRegister ? t("auth.createAccount") : t("auth.welcomeBack")}
        </h2>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <>
              <input
                type="text"
                placeholder={t("auth.fullName")}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input-field"
              />
              <input
                type="text"
                placeholder={t("auth.companyName")}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="input-field"
              />
            </>
          )}
          <input
            type="email"
            placeholder={t("auth.email")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field"
            required
          />
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder={t("auth.password")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field pe-12"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute end-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full disabled:opacity-50">
            {submitting ? t("common.loading") : isRegister ? t("auth.createAccount") : t("auth.signIn")}
          </button>

          {!isRegister && (
            <div className="text-end">
              <Link to="/forgot-password" className="text-xs text-gray-500 hover:text-accent transition-colors">
                {t("auth.forgotPassword")}
              </Link>
            </div>
          )}
        </form>

        <p className="text-center text-gray-500 mt-6 text-sm">
          {isRegister ? t("auth.alreadyHaveAccount") : t("auth.dontHaveAccount")}{" "}
          <button
            onClick={() => {
              setIsRegister(!isRegister);
              setError("");
            }}
            className="text-accent hover:text-accent-light transition-colors"
          >
            {isRegister ? t("auth.signIn") : t("auth.createAccount")}
          </button>
        </p>
      </div>
    </div>
  );
}
