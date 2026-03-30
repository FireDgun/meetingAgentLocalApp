import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { Users, Clock, BarChart3, Calendar, TrendingUp, Mic, Award } from "lucide-react";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";

interface OrgStats {
  total_meetings: number;
  total_hours: number;
  avg_meetings_per_employee: number;
  most_common_meeting_type: string | null;
  most_active_day: string | null;
  total_members: number;
}

interface EmployeeStat {
  user_id: string;
  email: string;
  full_name: string | null;
  total_recordings: number;
  total_hours: number;
  avg_duration_minutes: number;
  last_active: string | null;
}

interface MeetingTypeBreakdown {
  meeting_type: string;
  count: number;
  percentage: number;
}

type SortKey = "name" | "recordings" | "total_hours" | "avg_duration" | "last_active";
type SortDir = "asc" | "desc";

const typeColors = [
  "bg-purple-500", "bg-blue-500", "bg-green-500", "bg-yellow-500",
  "bg-red-500", "bg-pink-500", "bg-indigo-500", "bg-teal-500",
];

export default function AdminDashboard() {
  const { t } = useTranslation();
  const { orgId } = useParams<{ orgId: string }>();
  const [stats, setStats] = useState<OrgStats | null>(null);
  const [employees, setEmployees] = useState<EmployeeStat[]>([]);
  const [types, setTypes] = useState<MeetingTypeBreakdown[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Sort state
  const [sortKey, setSortKey] = useState<SortKey>("total_hours");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  // Date range filter state
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  const fetchAll = async () => {
    if (!orgId) return;
    setLoading(true);
    setError(null);

    try {
      const params: Record<string, string> = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      const qs = new URLSearchParams(params).toString();
      const suffix = qs ? `?${qs}` : "";

      const [statsRes, empRes, typesRes] = await Promise.all([
        api.get(`/orgs/${orgId}/admin/stats${suffix}`),
        api.get(`/orgs/${orgId}/admin/employees${suffix}`),
        api.get(`/orgs/${orgId}/admin/meeting-types${suffix}`),
      ]);
      setStats(statsRes.data);
      setEmployees(empRes.data);
      setTypes(typesRes.data);
    } catch (err: any) {
      setError(err.response?.status === 403 ? t("admin.adminRequired") : t("admin.loadFailed"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, t]);

  // Handle sort toggle
  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const sortIndicator = (key: SortKey) => {
    if (sortKey !== key) return "";
    return sortDir === "asc" ? " \u2191" : " \u2193";
  };

  // Sorted employees
  const sortedEmployees = useMemo(() => {
    const sorted = [...employees].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case "name":
          cmp = (a.full_name || a.email).localeCompare(b.full_name || b.email);
          break;
        case "recordings":
          cmp = a.total_recordings - b.total_recordings;
          break;
        case "total_hours":
          cmp = a.total_hours - b.total_hours;
          break;
        case "avg_duration":
          cmp = a.avg_duration_minutes - b.avg_duration_minutes;
          break;
        case "last_active": {
          const da = a.last_active ? new Date(a.last_active).getTime() : 0;
          const db_ = b.last_active ? new Date(b.last_active).getTime() : 0;
          cmp = da - db_;
          break;
        }
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return sorted;
  }, [employees, sortKey, sortDir]);

  // Top talkers
  const topByHours = useMemo(() => {
    return [...employees].sort((a, b) => b.total_hours - a.total_hours).slice(0, 3);
  }, [employees]);

  const topByCount = useMemo(() => {
    return [...employees].sort((a, b) => b.total_recordings - a.total_recordings).slice(0, 3);
  }, [employees]);

  const maxHours = topByHours.length > 0 ? topByHours[0].total_hours : 1;
  const maxCount = topByCount.length > 0 ? topByCount[0].total_recordings : 1;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-8 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass-card p-5"><div className="skeleton h-16 w-full" /></div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card p-12 text-center">
        <p className="text-red-400">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold mb-1">{t("admin.title")}</h1>
        <p className="text-gray-500 text-sm">{t("admin.subtitle")}</p>
      </div>

      {/* Date Range Filter */}
      <div className="glass-card p-4 flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-gray-400 font-medium">{t("admin.startDate", "Start Date")}</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="bg-surface-elevated border border-surface-border rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-1 focus:ring-accent"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-gray-400 font-medium">{t("admin.endDate", "End Date")}</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="bg-surface-elevated border border-surface-border rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-1 focus:ring-accent"
          />
        </div>
        <button
          onClick={fetchAll}
          className="bg-accent hover:bg-accent/80 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          {t("admin.applyFilter", "Apply Filter")}
        </button>
        {(startDate || endDate) && (
          <button
            onClick={() => {
              setStartDate("");
              setEndDate("");
              // Trigger refetch after clearing (use timeout to let state update)
              setTimeout(() => fetchAll(), 0);
            }}
            className="text-gray-400 hover:text-gray-200 text-sm underline transition-colors"
          >
            {t("admin.clearFilter", "Clear")}
          </button>
        )}
      </div>

      {/* Summary Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <StatCard icon={<BarChart3 className="w-5 h-5" />} label={t("admin.totalMeetings")} value={stats.total_meetings} />
          <StatCard icon={<Clock className="w-5 h-5" />} label={t("admin.totalHours")} value={`${stats.total_hours}h`} />
          <StatCard icon={<Users className="w-5 h-5" />} label={t("admin.teamSize")} value={stats.total_members} />
          <StatCard icon={<TrendingUp className="w-5 h-5" />} label={t("admin.avgPerEmployee")} value={stats.avg_meetings_per_employee} />
          <StatCard icon={<Calendar className="w-5 h-5" />} label={t("admin.mostActiveDay")} value={stats.most_active_day || t("common.na")} />
        </div>
      )}

      {/* Top Talkers Section */}
      {employees.length > 0 && (
        <div className="glass-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Award className="w-5 h-5 text-accent" />
            <h3 className="text-sm font-semibold text-gray-300">{t("admin.topTalkers", "Top Talkers")}</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Top 3 by Hours */}
            <div>
              <h4 className="text-xs text-gray-500 font-medium mb-3 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {t("admin.topByHours", "Most Hours")}
              </h4>
              <div className="space-y-2">
                {topByHours.map((emp, i) => (
                  <div key={emp.user_id} className="flex items-center gap-3">
                    <span className="text-xs text-gray-500 w-4 text-right font-mono">{i + 1}.</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-300 truncate">{emp.full_name || emp.email}</p>
                      <div className="w-full bg-surface-elevated rounded-full h-2 mt-1">
                        <div
                          className="h-2 rounded-full bg-purple-500 transition-all"
                          style={{ width: `${(emp.total_hours / (maxHours || 1)) * 100}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-xs text-gray-400 whitespace-nowrap">{emp.total_hours}h</span>
                  </div>
                ))}
              </div>
            </div>
            {/* Top 3 by Recording Count */}
            <div>
              <h4 className="text-xs text-gray-500 font-medium mb-3 flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5" />
                {t("admin.topByRecordings", "Most Recordings")}
              </h4>
              <div className="space-y-2">
                {topByCount.map((emp, i) => (
                  <div key={emp.user_id} className="flex items-center gap-3">
                    <span className="text-xs text-gray-500 w-4 text-right font-mono">{i + 1}.</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-300 truncate">{emp.full_name || emp.email}</p>
                      <div className="w-full bg-surface-elevated rounded-full h-2 mt-1">
                        <div
                          className="h-2 rounded-full bg-blue-500 transition-all"
                          style={{ width: `${(emp.total_recordings / (maxCount || 1)) * 100}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-xs text-gray-400 whitespace-nowrap">{emp.total_recordings}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Meeting Type Breakdown */}
        <div className="glass-card p-5 lg:col-span-1">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">{t("admin.meetingTypes")}</h3>
          {types.length === 0 ? (
            <p className="text-gray-500 text-sm">{t("admin.noData")}</p>
          ) : (
            <div className="space-y-3">
              {types.map((tp, i) => (
                <div key={tp.meeting_type}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-400">{t(`meetingTypes.${tp.meeting_type}`, tp.meeting_type)}</span>
                    <span className="text-gray-500">{tp.count} ({tp.percentage}%)</span>
                  </div>
                  <div className="w-full bg-surface-elevated rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${typeColors[i % typeColors.length]}`}
                      style={{ width: `${tp.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Employee Stats Table */}
        <div className="glass-card p-5 lg:col-span-2">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">{t("admin.employeePerformance")}</h3>
          {employees.length === 0 ? (
            <p className="text-gray-500 text-sm">{t("admin.noEmployees")}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-gray-500 text-xs border-b border-surface-border">
                    <th
                      className="text-start pb-3 font-medium cursor-pointer hover:text-gray-300 select-none"
                      onClick={() => handleSort("name")}
                    >
                      {t("admin.employee")}{sortIndicator("name")}
                    </th>
                    <th
                      className="text-end pb-3 font-medium cursor-pointer hover:text-gray-300 select-none"
                      onClick={() => handleSort("recordings")}
                    >
                      {t("admin.recordings")}{sortIndicator("recordings")}
                    </th>
                    <th
                      className="text-end pb-3 font-medium cursor-pointer hover:text-gray-300 select-none"
                      onClick={() => handleSort("total_hours")}
                    >
                      {t("admin.totalHours")}{sortIndicator("total_hours")}
                    </th>
                    <th
                      className="text-end pb-3 font-medium cursor-pointer hover:text-gray-300 select-none"
                      onClick={() => handleSort("avg_duration")}
                    >
                      {t("admin.avgDuration")}{sortIndicator("avg_duration")}
                    </th>
                    <th
                      className="text-end pb-3 font-medium cursor-pointer hover:text-gray-300 select-none"
                      onClick={() => handleSort("last_active")}
                    >
                      {t("admin.lastActive")}{sortIndicator("last_active")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedEmployees.map((emp) => (
                    <tr key={emp.user_id} className="border-b border-surface-border/50 hover:bg-surface-hover/30">
                      <td className="py-3">
                        <div>
                          <p className="text-gray-300 font-medium">{emp.full_name || emp.email}</p>
                          {emp.full_name && <p className="text-gray-600 text-xs">{emp.email}</p>}
                        </div>
                      </td>
                      <td className="py-3 text-end text-gray-400">{emp.total_recordings}</td>
                      <td className="py-3 text-end text-gray-400">{emp.total_hours}h</td>
                      <td className="py-3 text-end text-gray-400">{emp.avg_duration_minutes}m</td>
                      <td className="py-3 text-end text-gray-500 text-xs">
                        {emp.last_active ? new Date(emp.last_active).toLocaleDateString() : t("admin.never")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <div className="glass-card p-4">
      <div className="flex items-center gap-2 text-accent mb-2">{icon}</div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-gray-500 mt-1">{label}</p>
    </div>
  );
}
