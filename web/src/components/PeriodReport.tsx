import { useEffect, useState } from "react";
import { BarChart3, Clock, Hash, TrendingUp } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { PeriodReport as PeriodReportType } from "@shared/types";
import api from "@/lib/api";

export default function PeriodReport() {
  const { t } = useTranslation();
  const [report, setReport] = useState<PeriodReportType | null>(null);
  const [period, setPeriod] = useState("monthly");

  useEffect(() => {
    api
      .get<PeriodReportType>("/reports/period", { params: { period } })
      .then(({ data }) => setReport(data))
      .catch(() => setReport(null));
  }, [period]);

  if (!report) return null;

  const stats = [
    { icon: Hash, label: t("report.totalMeetings"), value: report.total_meetings },
    { icon: Clock, label: t("report.totalHours"), value: `${report.total_hours}h` },
    { icon: BarChart3, label: t("report.avgDuration"), value: `${Math.round(report.avg_duration_seconds / 60)}m` },
    { icon: TrendingUp, label: t("report.topTopics"), value: report.top_topics.length },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">{t("report.title")}</h2>
        <div className="flex gap-1">
          {(["daily", "weekly", "monthly"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-200 ${
                period === p
                  ? "bg-accent text-white"
                  : "text-gray-400 hover:text-white hover:bg-surface-hover"
              }`}
            >
              {t(`report.${p}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map(({ icon: Icon, label, value }) => (
          <div key={label} className="glass-card p-4">
            <Icon className="w-4 h-4 text-accent mb-2" />
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs text-gray-500 mt-1">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
