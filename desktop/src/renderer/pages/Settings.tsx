import { Key, LogOut, User } from "lucide-react";
import { useTranslation } from "react-i18next";

interface Props {
  onLogout: () => void;
}

export default function Settings({ onLogout }: Props) {
  const { t } = useTranslation();
  const email = localStorage.getItem("email") || "Unknown";
  const apiUrl = localStorage.getItem("api_url") || "http://localhost:8001";

  return (
    <div className="p-6 max-w-lg mx-auto space-y-6">
      <h1 className="text-xl font-bold">{t("settings.title")}</h1>

      {/* Account */}
      <div className="glass-card p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-300 mb-4">
          <User className="w-4 h-4 text-accent" />
          {t("settings.account")}
        </h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">{t("settings.email")}</span>
            <span className="text-sm text-white">{email}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">{t("settings.server")}</span>
            <span className="text-sm text-gray-400">{apiUrl}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">{t("settings.status")}</span>
            <span className="text-xs text-green-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
              {t("settings.connected")}
            </span>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="mt-5 w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-red-500/10 text-red-400 text-sm hover:bg-red-500/20 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          {t("settings.signOut")}
        </button>
      </div>

      {/* About */}
      <div className="glass-card p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-300 mb-3">
          <Key className="w-4 h-4 text-accent" />
          {t("settings.about")}
        </h2>
        <div className="text-xs text-gray-500 space-y-1">
          <p>{t("settings.version")}</p>
          <p>{t("settings.storageInfo")}</p>
          <p>{t("settings.uploadInfo")}</p>
        </div>
      </div>
    </div>
  );
}
