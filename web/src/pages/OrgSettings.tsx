import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Building2, Shield, UserPlus, Users, Crown } from "lucide-react";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";

interface OrgDetails {
  id: string;
  name: string;
  slug: string;
  plan_type: string;
  created_at: string;
}

interface OrgMember {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  role: string;
  joined_at: string;
}

const roleBadgeColors: Record<string, string> = {
  owner: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  admin: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  member: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  viewer: "bg-gray-500/10 text-gray-400 border-gray-500/20",
};

export default function OrgSettings() {
  const { t } = useTranslation();
  const { orgId } = useParams<{ orgId: string }>();
  const [org, setOrg] = useState<OrgDetails | null>(null);
  const [members, setMembers] = useState<OrgMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [inviting, setInviting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [myRole, setMyRole] = useState<string | null>(null);

  useEffect(() => {
    if (!orgId) return;

    const fetchData = async () => {
      try {
        const [orgRes, membersRes] = await Promise.all([
          api.get(`/orgs/${orgId}`),
          api.get(`/orgs/${orgId}/members`),
        ]);
        setOrg(orgRes.data);
        setMembers(membersRes.data);

        const myOrgs = await api.get("/orgs/my");
        const mine = myOrgs.data.find((o: any) => o.org_id === orgId);
        if (mine) setMyRole(mine.role);
      } catch (err: any) {
        setError(err.response?.data?.detail || t("org.loadFailed"));
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [orgId]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviting(true);
    try {
      const { data } = await api.post(`/orgs/${orgId}/invite`, {
        email: inviteEmail,
        role: inviteRole,
      });
      setMembers((prev) => [...prev, data]);
      setInviteEmail("");
    } catch (err: any) {
      alert(err.response?.data?.detail || t("org.inviteFailed"));
    } finally {
      setInviting(false);
    }
  };

  const changeRole = async (userId: string, newRole: string) => {
    try {
      await api.put(`/orgs/${orgId}/members/${userId}`, { role: newRole });
      setMembers((prev) =>
        prev.map((m) => (m.user_id === userId ? { ...m, role: newRole } : m))
      );
    } catch (err: any) {
      alert(err.response?.data?.detail || t("org.roleChangeFailed"));
    }
  };

  const isAdmin = myRole === "owner" || myRole === "admin";

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-8 w-64" />
        <div className="glass-card p-6"><div className="skeleton h-32 w-full" /></div>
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
    <div className="space-y-8 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3">
            <Building2 className="w-7 h-7 text-accent" />
            {org?.name}
          </h1>
          <p className="text-gray-500 text-sm mt-1">{t("org.settingsSubtitle")}</p>
        </div>
        {isAdmin && (
          <Link
            to={`/org/${orgId}/admin`}
            className="btn-primary flex items-center gap-2 px-4 py-2 text-sm"
          >
            <Shield className="w-4 h-4" />
            {t("nav.adminDashboard")}
          </Link>
        )}
      </div>

      {/* Org Info */}
      <div className="glass-card p-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold mb-4">
          <Building2 className="w-5 h-5 text-accent" />
          {t("org.details")}
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-gray-500">{t("org.name")}</label>
            <p className="text-sm">{org?.name}</p>
          </div>
          <div>
            <label className="text-xs text-gray-500">{t("org.slug")}</label>
            <p className="text-sm font-mono text-gray-400">{org?.slug}</p>
          </div>
          <div>
            <label className="text-xs text-gray-500">{t("org.plan")}</label>
            <p className="text-sm capitalize">{org?.plan_type}</p>
          </div>
          <div>
            <label className="text-xs text-gray-500">{t("org.created")}</label>
            <p className="text-sm">{org?.created_at ? new Date(org.created_at).toLocaleDateString() : "—"}</p>
          </div>
        </div>
      </div>

      {/* Invite Member */}
      {isAdmin && (
        <div className="glass-card p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold mb-4">
            <UserPlus className="w-5 h-5 text-accent" />
            {t("org.inviteMember")}
          </h2>
          <form onSubmit={handleInvite} className="flex gap-3">
            <input
              type="email"
              placeholder="user@example.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className="flex-1 px-4 py-2 bg-surface-base border border-surface-border rounded-lg text-sm focus:outline-none focus:border-accent"
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              className="px-3 py-2 bg-surface-base border border-surface-border rounded-lg text-sm focus:outline-none focus:border-accent"
            >
              <option value="member">{t("org.roles.member")}</option>
              <option value="admin">{t("org.roles.admin")}</option>
              <option value="viewer">{t("org.roles.viewer")}</option>
            </select>
            <button
              type="submit"
              disabled={inviting}
              className="btn-primary px-4 py-2 text-sm disabled:opacity-50"
            >
              {inviting ? t("org.inviting") : t("org.invite")}
            </button>
          </form>
        </div>
      )}

      {/* Members List */}
      <div className="glass-card p-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold mb-4">
          <Users className="w-5 h-5 text-accent" />
          {t("org.members")} ({members.length})
        </h2>
        <div className="space-y-3">
          {members.map((m) => (
            <div key={m.id} className="flex items-center justify-between py-3 border-b border-surface-border/50 last:border-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-accent/10 text-accent flex items-center justify-center text-sm font-bold">
                  {(m.full_name || m.email)[0].toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-medium">{m.full_name || m.email}</p>
                  {m.full_name && <p className="text-xs text-gray-500">{m.email}</p>}
                </div>
              </div>
              <div className="flex items-center gap-3">
                {isAdmin && m.role !== "owner" ? (
                  <select
                    value={m.role}
                    onChange={(e) => changeRole(m.user_id, e.target.value)}
                    className="px-2 py-1 text-xs bg-surface-base border border-surface-border rounded-lg focus:outline-none focus:border-accent"
                  >
                    <option value="admin">{t("org.roles.admin")}</option>
                    <option value="member">{t("org.roles.member")}</option>
                    <option value="viewer">{t("org.roles.viewer")}</option>
                  </select>
                ) : (
                  <span className={`px-2.5 py-0.5 text-xs font-medium rounded-full border ${roleBadgeColors[m.role] || roleBadgeColors.member}`}>
                    {m.role === "owner" && <Crown className="w-3 h-3 inline me-1" />}
                    {t(`org.roles.${m.role}`, m.role)}
                  </span>
                )}
                <span className="text-xs text-gray-600">
                  {new Date(m.joined_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
