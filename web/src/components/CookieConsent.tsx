import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function CookieConsent() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem("cookie_consent");
    if (!consent) {
      setVisible(true);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem("cookie_consent", "accepted");
    setVisible(false);
  };

  const handleDecline = () => {
    localStorage.setItem("cookie_consent", "declined");
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4">
      <div
        className="max-w-4xl mx-auto rounded-2xl border border-white/10 p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4"
        style={{
          background: "rgba(15, 15, 20, 0.75)",
          backdropFilter: "blur(20px) saturate(180%)",
          WebkitBackdropFilter: "blur(20px) saturate(180%)",
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
        }}
      >
        <div className="flex-1 text-sm text-gray-300 leading-relaxed">
          <p>
            {t("cookie.message", "We use cookies to improve your experience. By continuing to use this site, you agree to our use of cookies.")}{" "}
            <Link
              to="/privacy"
              className="text-accent hover:text-accent/80 underline transition-colors"
            >
              {t("cookie.privacyPolicy", "Privacy Policy")}
            </Link>
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={handleDecline}
            className="px-4 py-2 text-sm font-medium text-gray-400 hover:text-gray-200 border border-white/10 rounded-lg transition-colors hover:bg-white/5"
          >
            {t("cookie.decline", "Decline")}
          </button>
          <button
            onClick={handleAccept}
            className="px-4 py-2 text-sm font-medium text-white bg-accent hover:bg-accent/80 rounded-lg transition-colors"
          >
            {t("cookie.accept", "Accept")}
          </button>
        </div>
      </div>
    </div>
  );
}
