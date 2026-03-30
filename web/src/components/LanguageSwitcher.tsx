import { useTranslation } from "react-i18next";
import { Globe } from "lucide-react";

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();

  const toggleLanguage = () => {
    const newLang = i18n.language === "he" ? "en" : "he";
    i18n.changeLanguage(newLang);
  };

  return (
    <button
      onClick={toggleLanguage}
      className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-400 hover:text-white bg-surface-elevated rounded-lg border border-surface-border hover:border-accent/30 transition-all"
    >
      <Globe className="w-4 h-4" />
      {i18n.language === "he" ? "English" : "עברית"}
    </button>
  );
}
