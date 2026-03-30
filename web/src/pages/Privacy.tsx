import { Link } from "react-router-dom";
import { Brain, ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function Privacy() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-surface-base">
      <div className="max-w-3xl mx-auto px-6 py-12">
        <Link to="/" className="flex items-center gap-2 text-gray-500 hover:text-white mb-8 text-sm transition-colors">
          <ArrowLeft className="w-4 h-4" /> {t("common.back")}
        </Link>

        <div className="flex items-center gap-3 mb-8">
          <Brain className="w-8 h-8 text-accent" />
          <h1 className="text-3xl font-bold">{t("privacy.title")}</h1>
        </div>

        <div className="prose prose-invert prose-sm max-w-none space-y-6 text-gray-300">
          <p className="text-gray-400">{t("privacy.lastUpdated")}: {new Date().toLocaleDateString()}</p>

          <h2 className="text-xl font-semibold text-white">{t("privacy.dataWeCollect")}</h2>
          <p>{t("privacy.dataWeCollectIntro")}</p>
          <ul className="list-disc list-inside space-y-1">
            <li>{t("privacy.dataWeCollectItems.account")}</li>
            <li>{t("privacy.dataWeCollectItems.recordings")}</li>
            <li>{t("privacy.dataWeCollectItems.transcripts")}</li>
            <li>{t("privacy.dataWeCollectItems.usage")}</li>
          </ul>

          <h2 className="text-xl font-semibold text-white">{t("privacy.howWeUse")}</h2>
          <p>{t("privacy.howWeUseIntro")}</p>
          <ul className="list-disc list-inside space-y-1">
            <li>{t("privacy.howWeUseItems.transcribing")}</li>
            <li>{t("privacy.howWeUseItems.summaries")}</li>
            <li>{t("privacy.howWeUseItems.statistics")}</li>
            <li>{t("privacy.howWeUseItems.improving")}</li>
          </ul>

          <h2 className="text-xl font-semibold text-white">{t("privacy.storage")}</h2>
          <p>{t("privacy.storageText")}</p>

          <h2 className="text-xl font-semibold text-white">{t("privacy.rights")}</h2>
          <p>{t("privacy.rightsIntro")}</p>
          <ul className="list-disc list-inside space-y-1">
            <li><strong>{t("privacy.rightsItems.access")}</strong></li>
            <li><strong>{t("privacy.rightsItems.rectification")}</strong></li>
            <li><strong>{t("privacy.rightsItems.erasure")}</strong></li>
            <li><strong>{t("privacy.rightsItems.portability")}</strong></li>
          </ul>
          <p>{t("privacy.rightsOutro")}</p>

          <h2 className="text-xl font-semibold text-white">{t("privacy.sharing")}</h2>
          <p>{t("privacy.sharingText")}</p>

          <h2 className="text-xl font-semibold text-white">{t("privacy.retention")}</h2>
          <p>{t("privacy.retentionText")}</p>

          <h2 className="text-xl font-semibold text-white">{t("privacy.contact")}</h2>
          <p>
            {t("privacy.contactText")}{" "}
            <a href="mailto:privacy@meetingmind.app" className="text-accent hover:text-accent-light">
              privacy@meetingmind.app
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
