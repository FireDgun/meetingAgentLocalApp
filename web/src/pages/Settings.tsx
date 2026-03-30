import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CreditCard, Download, Shield, Trash2, User } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { CurrentPlan, Plan } from "@shared/types";
import { useAuth } from "@/hooks/useAuth";
import PlanBadge from "@/components/PlanBadge";
import api from "@/lib/api";

export default function Settings() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [currentPlan, setCurrentPlan] = useState<CurrentPlan | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);

  useEffect(() => {
    api.get<CurrentPlan>("/billing/current").then(({ data }) => setCurrentPlan(data)).catch(() => {});
    api.get<Plan[]>("/billing/plans").then(({ data }) => setPlans(data)).catch(() => {});
  }, []);

  const subscribe = async (planId: string) => {
    await api.post("/billing/subscribe", { plan_id: planId });
    const { data } = await api.get<CurrentPlan>("/billing/current");
    setCurrentPlan(data);
  };

  const exportData = async () => {
    try {
      const { data } = await api.get("/gdpr/export", { responseType: "blob" });
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `meetingmind-data-export.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert(t("settings.exportFailed"));
    }
  };

  const deleteAccount = async () => {
    if (!confirm(t("settings.deleteConfirmFirst"))) return;
    if (!confirm(t("settings.deleteConfirmSecond"))) return;

    try {
      await api.delete("/gdpr/delete-account");
      logout();
      navigate("/login");
    } catch {
      alert(t("settings.deleteFailed"));
    }
  };

  return (
    <div className="space-y-8 max-w-2xl">
      <h1 className="text-2xl font-bold">{t("settings.title")}</h1>

      {/* Profile */}
      <div className="glass-card p-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold mb-4">
          <User className="w-5 h-5 text-accent" />
          {t("settings.profile")}
        </h2>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-gray-500">{t("settings.email")}</label>
            <p className="text-sm">{user?.email}</p>
          </div>
          <div>
            <label className="text-xs text-gray-500">{t("settings.name")}</label>
            <p className="text-sm">{user?.full_name || "—"}</p>
          </div>
          <div>
            <label className="text-xs text-gray-500">{t("settings.company")}</label>
            <p className="text-sm">{user?.company_name || "—"}</p>
          </div>
        </div>
      </div>

      {/* Billing */}
      <div className="glass-card p-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold mb-4">
          <CreditCard className="w-5 h-5 text-accent" />
          {t("settings.billing")}
        </h2>

        {currentPlan && (
          <div className="mb-6 space-y-4">
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-400">{t("settings.currentPlan")}:</span>
              <PlanBadge planName={currentPlan.plan?.name || "Free"} />
            </div>

            {/* Usage bars */}
            {currentPlan.plan?.max_meetings_per_month && (
              <div>
                <div className="flex justify-between text-xs text-gray-400 mb-1">
                  <span>{t("settings.meetings")}</span>
                  <span>
                    {currentPlan.meetings_used} / {currentPlan.plan.max_meetings_per_month}
                  </span>
                </div>
                <div className="h-2 bg-surface-elevated rounded-full overflow-hidden">
                  <div
                    className="h-full bg-accent rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, (currentPlan.meetings_used / currentPlan.plan.max_meetings_per_month) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}
            {currentPlan.plan?.max_hours_per_month && (
              <div>
                <div className="flex justify-between text-xs text-gray-400 mb-1">
                  <span>{t("settings.hours")}</span>
                  <span>
                    {currentPlan.hours_used.toFixed(1)} / {currentPlan.plan.max_hours_per_month}
                  </span>
                </div>
                <div className="h-2 bg-surface-elevated rounded-full overflow-hidden">
                  <div
                    className="h-full bg-accent rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, (currentPlan.hours_used / currentPlan.plan.max_hours_per_month) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Plan cards */}
        <div className="grid grid-cols-2 gap-3">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`glass-card p-4 ${
                currentPlan?.plan?.id === plan.id ? "border-accent" : ""
              }`}
            >
              <h3 className="font-semibold text-sm">{plan.name}</h3>
              <p className="text-2xl font-bold mt-1">
                ${Number(plan.price_monthly)}
                <span className="text-xs text-gray-500 font-normal">{t("settings.perMonth")}</span>
              </p>
              <div className="text-xs text-gray-500 mt-2 space-y-1">
                <p>{plan.max_meetings_per_month ?? t("settings.unlimited")} {t("settings.meetingsPerMonth")}</p>
                <p>{plan.max_hours_per_month ?? t("settings.unlimited")} {t("settings.hoursPerMonth")}</p>
              </div>
              {currentPlan?.plan?.id !== plan.id && (
                <button
                  onClick={() => subscribe(plan.id)}
                  className="btn-primary text-xs mt-3 w-full py-2"
                >
                  {t("settings.switch")}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Data & Privacy */}
      <div className="glass-card p-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold mb-4">
          <Shield className="w-5 h-5 text-accent" />
          {t("settings.dataPrivacy")}
        </h2>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">{t("settings.exportData")}</p>
              <p className="text-xs text-gray-500">{t("settings.exportDescription")}</p>
            </div>
            <button
              onClick={exportData}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-surface-elevated hover:bg-surface-hover border border-surface-border rounded-lg transition-colors"
            >
              <Download className="w-4 h-4" />
              {t("settings.export")}
            </button>
          </div>

          <div className="border-t border-surface-border pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-red-400">{t("settings.deleteAccount")}</p>
                <p className="text-xs text-gray-500">{t("settings.deleteDescription")}</p>
              </div>
              <button
                onClick={deleteAccount}
                className="flex items-center gap-2 px-4 py-2 text-sm text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                {t("common.delete")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
