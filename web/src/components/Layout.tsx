import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { Brain, Building2, LayoutDashboard, LogOut, Settings, Shield, Sparkles, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import api from "@/lib/api";
import clsx from "clsx";

interface OrgMembership {
  org_id: string;
  org_name: string;
  role: string;
}

export default function Layout() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const [orgs, setOrgs] = useState<OrgMembership[]>([]);

  const navItems = [
    { to: "/", icon: LayoutDashboard, label: t("nav.dashboard") },
    { to: "/team", icon: Users, label: t("nav.team") },
    { to: "/templates", icon: Sparkles, label: t("nav.templates") },
    { to: "/settings", icon: Settings, label: t("nav.settings") },
  ];

  useEffect(() => {
    api.get<OrgMembership[]>("/orgs/my")
      .then(({ data }) => setOrgs(data))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-surface-base flex">
      {/* Sidebar */}
      <aside className="w-64 bg-surface-elevated border-r border-surface-border flex flex-col shrink-0">
        <div className="flex items-center gap-3 px-6 py-5 border-b border-surface-border">
          <Brain className="w-8 h-8 text-accent" />
          <span className="text-xl font-bold">{t("app.name")}</span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                clsx(
                  "flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-accent/15 text-accent"
                    : "text-gray-400 hover:text-white hover:bg-surface-hover"
                )
              }
            >
              <Icon className="w-5 h-5" />
              {label}
            </NavLink>
          ))}

          {/* Organization links */}
          {orgs.length > 0 && (
            <>
              <div className="pt-4 pb-1 px-4">
                <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider">{t("nav.organizations")}</p>
              </div>
              {orgs.map((org) => (
                <div key={org.org_id} className="space-y-0.5">
                  <NavLink
                    to={`/org/${org.org_id}`}
                    className={({ isActive }) =>
                      clsx(
                        "flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                        isActive
                          ? "bg-accent/15 text-accent"
                          : "text-gray-400 hover:text-white hover:bg-surface-hover"
                      )
                    }
                  >
                    <Building2 className="w-5 h-5" />
                    {org.org_name}
                  </NavLink>
                  {(org.role === "owner" || org.role === "admin") && (
                    <NavLink
                      to={`/org/${org.org_id}/admin`}
                      className={({ isActive }) =>
                        clsx(
                          "flex items-center gap-3 px-4 py-2 rounded-lg text-xs font-medium transition-all duration-200 ms-4",
                          isActive
                            ? "bg-accent/15 text-accent"
                            : "text-gray-500 hover:text-white hover:bg-surface-hover"
                        )
                      }
                    >
                      <Shield className="w-4 h-4" />
                      {t("nav.adminDashboard")}
                    </NavLink>
                  )}
                </div>
              ))}
            </>
          )}
        </nav>

        <div className="p-3 border-t border-surface-border space-y-3">
          <div className="flex justify-center">
            <LanguageSwitcher />
          </div>
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{user?.full_name || user?.email}</p>
              <p className="text-xs text-gray-500 truncate">{user?.email}</p>
            </div>
            <button
              onClick={logout}
              className="p-2 text-gray-500 hover:text-white rounded-lg hover:bg-surface-hover transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto p-8">
        <Outlet />
      </main>
    </div>
  );
}
