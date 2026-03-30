import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import en from "./en.json";
import he from "./he.json";

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      he: { translation: he },
    },
    fallbackLng: "en",
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ["localStorage", "navigator"],
      lookupLocalStorage: "meetingmind_lang",
      caches: ["localStorage"],
    },
  });

// Update document direction when language changes
i18n.on("languageChanged", (lng) => {
  const dir = lng === "he" ? "rtl" : "ltr";
  document.documentElement.dir = dir;
  document.documentElement.lang = lng;
});

// Set initial direction
const dir = i18n.language === "he" ? "rtl" : "ltr";
document.documentElement.dir = dir;
document.documentElement.lang = i18n.language;

export default i18n;
