import { useEffect, useState } from "react";
import { FileText, Plus, Pencil, Trash2, X, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import api from "@/lib/api";

interface Template {
  id: string;
  name: string;
  description: string | null;
  prompt_additions: string | null;
  organization_id: string | null;
  is_default: boolean;
  created_at: string;
}

interface TemplateForm {
  name: string;
  description: string;
  prompt_additions: string;
  organization_id: string | null;
  is_default: boolean;
}

const emptyForm: TemplateForm = {
  name: "",
  description: "",
  prompt_additions: "",
  organization_id: null,
  is_default: false,
};

export default function Templates() {
  const { t } = useTranslation();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TemplateForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTemplates = async () => {
    try {
      const { data } = await api.get<Template[]>("/templates");
      setTemplates(data);
    } catch {
      setError(t("templates.createFailed"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const openCreate = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
    setError(null);
  };

  const openEdit = (template: Template) => {
    setForm({
      name: template.name,
      description: template.description || "",
      prompt_additions: template.prompt_additions || "",
      organization_id: template.organization_id,
      is_default: template.is_default,
    });
    setEditingId(template.id);
    setShowForm(true);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      if (editingId) {
        const { data } = await api.put<Template>(`/templates/${editingId}`, {
          name: form.name,
          description: form.description || null,
          prompt_additions: form.prompt_additions || null,
          is_default: form.is_default,
        });
        setTemplates((prev) =>
          prev.map((t) => (t.id === editingId ? data : t))
        );
      } else {
        const { data } = await api.post<Template>("/templates", {
          name: form.name,
          description: form.description || null,
          prompt_additions: form.prompt_additions || null,
          organization_id: form.organization_id,
          is_default: form.is_default,
        });
        setTemplates((prev) => [...prev, data]);
      }
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          (editingId ? t("templates.updateFailed") : t("templates.createFailed"))
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t("templates.deleteConfirm"))) return;
    try {
      await api.delete(`/templates/${id}`);
      setTemplates((prev) => prev.filter((t) => t.id !== id));
    } catch (err: any) {
      alert(err.response?.data?.detail || t("templates.deleteFailed"));
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-8 w-64" />
        <div className="glass-card p-6">
          <div className="skeleton h-32 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3">
            <Sparkles className="w-7 h-7 text-accent" />
            {t("templates.title")}
          </h1>
          <p className="text-gray-500 text-sm mt-1">{t("templates.subtitle")}</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2 px-4 py-2 text-sm">
          <Plus className="w-4 h-4" />
          {t("templates.createTemplate")}
        </button>
      </div>

      {/* Template Form Modal */}
      {showForm && (
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">
              {editingId ? t("templates.editTemplate") : t("templates.createTemplate")}
            </h2>
            <button
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
                setError(null);
              }}
              className="p-1.5 text-gray-500 hover:text-white rounded-lg hover:bg-surface-hover transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">{t("templates.name")}</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-4 py-2 bg-surface-base border border-surface-border rounded-lg text-sm focus:outline-none focus:border-accent"
                placeholder={t("templates.namePlaceholder")}
                required
              />
            </div>

            <div>
              <label className="text-xs text-gray-500 mb-1 block">{t("templates.description")}</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-4 py-2 bg-surface-base border border-surface-border rounded-lg text-sm focus:outline-none focus:border-accent"
                placeholder={t("templates.descriptionPlaceholder")}
              />
            </div>

            <div>
              <label className="text-xs text-gray-500 mb-1 block">{t("templates.promptAdditions")}</label>
              <textarea
                value={form.prompt_additions}
                onChange={(e) => setForm({ ...form, prompt_additions: e.target.value })}
                className="w-full px-4 py-2 bg-surface-base border border-surface-border rounded-lg text-sm focus:outline-none focus:border-accent min-h-[100px] resize-y"
                placeholder={t("templates.promptAdditionsPlaceholder")}
                rows={4}
              />
            </div>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setError(null);
                }}
                className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
              >
                {t("common.cancel")}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary px-4 py-2 text-sm disabled:opacity-50"
              >
                {saving ? t("templates.saving") : t("templates.save")}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Templates List */}
      {templates.length === 0 && !showForm ? (
        <div className="glass-card p-12 text-center">
          <FileText className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-500 text-sm">{t("templates.noTemplates")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {templates.map((template) => (
            <div key={template.id} className="glass-card p-5 flex flex-col">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold">{template.name}</h3>
                  <span
                    className={`px-2 py-0.5 text-xs font-medium rounded-full border ${
                      template.is_default
                        ? "bg-accent/10 text-accent border-accent/20"
                        : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                    }`}
                  >
                    {template.is_default ? t("templates.default") : t("templates.custom")}
                  </span>
                </div>
                {!template.is_default && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(template)}
                      className="p-1.5 text-gray-500 hover:text-accent rounded-lg hover:bg-surface-hover transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(template.id)}
                      className="p-1.5 text-gray-500 hover:text-red-400 rounded-lg hover:bg-surface-hover transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {template.description && (
                <p className="text-xs text-gray-500 mb-3">{template.description}</p>
              )}

              {template.prompt_additions && (
                <div className="mt-auto pt-3 border-t border-surface-border/50">
                  <p className="text-xs text-gray-600 line-clamp-3 font-mono">
                    {template.prompt_additions}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
