import { Link } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function NotFound() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-base px-4">
      <div className="glass-card p-10 text-center max-w-md">
        <AlertCircle className="w-16 h-16 text-accent mx-auto mb-6" />
        <h1 className="text-4xl font-bold text-white mb-2">404</h1>
        <p className="text-gray-400 mb-8">{t("common.pageNotFound")}</p>
        <Link
          to="/"
          className="btn-primary inline-block px-6 py-2.5"
        >
          {t("common.backToHome")}
        </Link>
      </div>
    </div>
  );
}
