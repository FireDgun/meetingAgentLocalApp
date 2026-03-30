import { Search } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMeetings } from "@/hooks/useMeetings";
import MeetingCard from "@/components/MeetingCard";
import PeriodReport from "@/components/PeriodReport";

export default function Dashboard() {
  const { t } = useTranslation();
  const { meetings, loading } = useMeetings();
  const [search, setSearch] = useState("");

  const filtered = meetings.filter(
    (m) =>
      !search ||
      m.title?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold mb-1">{t("dashboard.title")}</h1>
        <p className="text-gray-500 text-sm">{t("dashboard.subtitle")}</p>
      </div>

      <PeriodReport />

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">{t("dashboard.recentMeetings")}</h2>
          <div className="relative">
            <Search className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder={t("dashboard.search")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field ps-9 py-2 text-sm w-64"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="glass-card p-5">
                <div className="skeleton h-5 w-3/4 mb-3" />
                <div className="skeleton h-4 w-1/2" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <p className="text-gray-500">{t("dashboard.noMeetings")}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((meeting) => (
              <MeetingCard key={meeting.id} meeting={meeting} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
