import { useState } from "react";
import { Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { useTranslation } from "react-i18next";

interface Props {
  onLogin: () => void;
}

export default function Login({ onLogin }: Props) {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [apiUrl, setApiUrl] = useState(
    localStorage.getItem("api_url") || "http://localhost:8001"
  );
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading">("idle");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setError("");

    const translateError = (code: string | undefined) => {
      if (!code) return t("auth.somethingWentWrong");
      const translated = t(`errors.${code}`, { defaultValue: "" });
      return translated || code;
    };

    try {
      if (isRegister) {
        let regRes: Response;
        try {
          regRes = await fetch(`${apiUrl}/api/v1/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
          });
        } catch {
          throw new Error(t("errors.NETWORK_ERROR"));
        }
        if (!regRes.ok) {
          const regData = await regRes.json().catch(() => null);
          throw new Error(translateError(regData?.detail));
        }
      }

      let res: Response;
      try {
        res = await fetch(`${apiUrl}/api/v1/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
      } catch {
        throw new Error(t("errors.NETWORK_ERROR"));
      }

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(translateError(data?.detail));
      }

      const data = await res.json();

      localStorage.setItem("api_url", apiUrl);
      localStorage.setItem("email", email);
      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem("refresh_token", data.refresh_token);

      if (window.electronAPI) {
        await window.electronAPI.registerComputer(apiUrl, data.access_token);
      }

      onLogin();
    } catch (err: any) {
      setError(err.message || t("auth.somethingWentWrong"));
      setStatus("idle");
    }
  };

  return (
    <div className="h-screen flex flex-col bg-surface-base">
      <div className="h-8 app-drag shrink-0" />

      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-accent/20 flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-accent"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" x2="12" y1="19" y2="22" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-white">{t("app.name")}</h1>
            <p className="text-sm text-gray-500 mt-1">
              {isRegister ? t("auth.createYourAccount") : t("auth.signInToContinue")}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">{t("auth.email")}</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field text-sm"
                placeholder="you@company.com"
                required
                autoFocus
              />
            </div>

            <div>
              <label className="text-xs text-gray-500 mb-1 block">{t("auth.password")}</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field text-sm"
                placeholder="••••••••"
                required
                minLength={4}
              />
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="flex items-center gap-1 text-xs text-gray-600 hover:text-gray-400 transition-colors"
              >
                {showAdvanced ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
                {t("auth.serverSettings")}
              </button>
              {showAdvanced && (
                <div className="mt-2">
                  <label className="text-xs text-gray-500 mb-1 block">{t("auth.apiUrl")}</label>
                  <input
                    type="url"
                    value={apiUrl}
                    onChange={(e) => setApiUrl(e.target.value)}
                    className="input-field text-sm"
                    placeholder="http://localhost:8001"
                  />
                </div>
              )}
            </div>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <button
              type="submit"
              disabled={status === "loading"}
              className="btn-primary w-full text-sm py-2.5 flex items-center justify-center gap-2"
            >
              {status === "loading" ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {isRegister ? t("auth.creatingAccount") : t("auth.signingIn")}
                </>
              ) : isRegister ? (
                t("auth.createAccount")
              ) : (
                t("auth.signIn")
              )}
            </button>
          </form>

          <p className="text-center text-xs text-gray-600 mt-6">
            {isRegister ? t("auth.alreadyHaveAccount") : t("auth.dontHaveAccount")}{" "}
            <button
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
              }}
              className="text-accent hover:text-accent-light transition-colors"
            >
              {isRegister ? t("auth.signIn") : t("auth.createOne")}
            </button>
          </p>

          <p className="text-center text-[11px] text-gray-700 mt-4">
            {t("auth.demo")}
          </p>
        </div>
      </div>
    </div>
  );
}
