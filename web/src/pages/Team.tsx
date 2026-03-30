import { useEffect, useState } from "react";
import { Monitor, Users, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Computer } from "@shared/types";
import api from "@/lib/api";

interface TeamMember {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
  created_at: string;
}

export default function Team() {
  const { t } = useTranslation();
  const [computers, setComputers] = useState<Computer[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [tab, setTab] = useState<"computers" | "members">("computers");

  useEffect(() => {
    api.get<Computer[]>("/team/computers").then(({ data }) => setComputers(data)).catch(() => {});
    api.get<TeamMember[]>("/team/members").then(({ data }) => setMembers(data)).catch(() => {});
  }, []);

  const deleteComputer = async (id: string) => {
    if (!confirm(t("team.removeComputer"))) return;
    await api.delete(`/team/computers/${id}`);
    setComputers((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t("team.title")}</h1>

      <div className="flex gap-1 bg-surface-elevated p-1 rounded-xl w-fit">
        <button
          onClick={() => setTab("computers")}
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 flex items-center gap-2 ${
            tab === "computers" ? "bg-accent text-white" : "text-gray-400 hover:text-white"
          }`}
        >
          <Monitor className="w-4 h-4" /> {t("team.computers")}
        </button>
        <button
          onClick={() => setTab("members")}
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 flex items-center gap-2 ${
            tab === "members" ? "bg-accent text-white" : "text-gray-400 hover:text-white"
          }`}
        >
          <Users className="w-4 h-4" /> {t("team.members")}
        </button>
      </div>

      {tab === "computers" && (
        <div className="space-y-3">
          {computers.length === 0 ? (
            <div className="glass-card p-8 text-center text-gray-500">
              {t("team.noComputers")}
            </div>
          ) : (
            computers.map((c) => (
              <div key={c.id} className="glass-card p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Monitor className="w-5 h-5 text-accent" />
                  <div>
                    <p className="text-sm font-medium">{c.name || "Unknown"}</p>
                    <p className="text-xs text-gray-500">
                      {c.machine_id?.slice(0, 12)}... — {t("team.lastSeen")}: {c.last_seen ? new Date(c.last_seen).toLocaleString() : t("team.never")}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => deleteComputer(c.id)}
                  className="p-2 text-gray-500 hover:text-red-400 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "members" && (
        <div className="space-y-3">
          {members.map((m) => (
            <div key={m.id} className="glass-card p-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">{m.full_name || m.email}</p>
                <p className="text-xs text-gray-500">{m.email} — {m.role}</p>
              </div>
              <span className="text-xs text-gray-500">
                {t("team.joined")} {new Date(m.created_at).toLocaleDateString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
