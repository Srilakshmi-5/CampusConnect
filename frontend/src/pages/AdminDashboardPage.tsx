import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Edit3,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  ELIGIBILITY_OPTIONS,
  OPPORTUNITY_CATEGORIES,
  OPPORTUNITY_DOMAINS,
  type EligibilityYear,
  type Opportunity,
  type OpportunityCategory,
  type OpportunityCreateInput,
  type OpportunityMode,
  type OpportunityType,
} from '@shared/types';
import { useOpportunities } from '../context/OpportunityContext';
import { formatDeadline, isClosingSoon } from '../utils/opportunityUtils';

const EMPTY_FORM: OpportunityCreateInput = {
  title: '',
  organization: '',
  category: 'Internship',
  domain: 'Web Development',
  duration: '8 Weeks',
  type: 'Free',
  mode: 'Online',
  eligibility: ['2nd Year', '3rd Year'],
  deadline: new Date(Date.now() + 14 * 86400 * 1000).toISOString().slice(0, 10),
  description: '',
  applyLink: 'https://',
  isVerified: true,
  isFeatured: false,
  location: '',
  stipendOrPrize: '',
};

export function AdminDashboardPage() {
  const {
    opportunities,
    createOpportunity,
    updateOpportunity,
    toggleFeatured,
    deleteOpportunity,
    notify,
  } = useOpportunities();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<OpportunityCreateInput>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return opportunities.filter((o) => {
      if (categoryFilter !== 'All' && o.category !== categoryFilter) {
        return false;
      }
      if (q) {
        const text = `${o.title} ${o.organization} ${o.domain}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [opportunities, search, categoryFilter]);

  const stats = useMemo(
    () => ({
      total: opportunities.length,
      featured: opportunities.filter((o) => o.isFeatured).length,
      closingSoon: opportunities.filter((o) => isClosingSoon(o.deadline)).length,
      freeCount: opportunities.filter((o) => o.type === 'Free').length,
    }),
    [opportunities]
  );

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (opp: Opportunity) => {
    setEditingId(opp.id);
    setForm({
      title: opp.title,
      organization: opp.organization,
      category: opp.category,
      domain: opp.domain,
      duration: opp.duration,
      type: opp.type,
      mode: opp.mode,
      eligibility: opp.eligibility,
      deadline: opp.deadline,
      description: opp.description,
      applyLink: opp.applyLink,
      isVerified: opp.isVerified,
      isFeatured: opp.isFeatured,
      location: opp.location || '',
      stipendOrPrize: opp.stipendOrPrize || '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const toggleEligibility = (year: EligibilityYear) => {
    setForm((prev) => {
      const exists = prev.eligibility.includes(year);
      const next = exists
        ? prev.eligibility.filter((y) => y !== year)
        : [...prev.eligibility, year];
      return { ...prev, eligibility: next.length > 0 ? next : ['All'] };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      if (editingId) {
        await updateOpportunity(editingId, form);
      } else {
        await createOpportunity(form);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to save opportunity.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDeadlineUpdate = async (opp: Opportunity, nextDate: string) => {
    if (!nextDate || nextDate === opp.deadline) return;
    try {
      await updateOpportunity(opp.id, { deadline: nextDate });
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Could not update deadline.',
        'error'
      );
    }
  };

  const handleDelete = async (opp: Opportunity) => {
    if (!window.confirm(`Delete "${opp.title}"? This action cannot be undone.`)) {
      return;
    }
    try {
      await deleteOpportunity(opp.id);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Failed to delete opportunity.',
        'error'
      );
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 border border-amber-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Control Center
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            Manage Opportunities
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Add, edit, feature, update deadlines, or remove listings in DynamoDB.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="cc-btn-primary px-5 py-2.5"
        >
          <Plus className="h-4 w-4" />
          Add Opportunity
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="cc-card p-4">
          <p className="text-xs font-semibold text-slate-500">Total Listings</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {stats.total}
          </p>
        </div>
        <div className="cc-card p-4">
          <p className="text-xs font-semibold text-slate-500">Featured</p>
          <p className="mt-2 text-2xl font-extrabold text-amber-600">
            {stats.featured}
          </p>
        </div>
        <div className="cc-card p-4">
          <p className="text-xs font-semibold text-slate-500">Closing Soon</p>
          <p className="mt-2 text-2xl font-extrabold text-rose-600">
            {stats.closingSoon}
          </p>
        </div>
        <div className="cc-card p-4">
          <p className="text-xs font-semibold text-slate-500">Free Listings</p>
          <p className="mt-2 text-2xl font-extrabold text-emerald-600">
            {stats.freeCount}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="cc-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search listings by title, org, or domain..."
            className="cc-input pl-10"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="cc-input sm:w-52"
        >
          <option value="All">All Categories</option>
          {OPPORTUNITY_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Management Table */}
      <div className="cc-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
              <tr>
                <th className="px-5 py-3.5">Opportunity</th>
                <th className="px-4 py-3.5">Category & Domain</th>
                <th className="px-4 py-3.5">Deadline (Quick Edit)</th>
                <th className="px-4 py-3.5">Featured</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filtered.map((opp) => (
                <tr key={opp.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <p className="font-bold text-slate-900">{opp.title}</p>
                    <p className="text-xs text-slate-500">
                      {opp.organization} • {opp.type} • {opp.mode}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <span className="inline-block rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                      {opp.category}
                    </span>
                    <p className="mt-1 text-xs text-slate-600">{opp.domain}</p>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="date"
                        aria-label={`Update deadline for ${opp.title}`}
                        defaultValue={opp.deadline}
                        onBlur={(e) =>
                          void handleQuickDeadlineUpdate(opp, e.target.value)
                        }
                        className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 focus:border-brand-500 focus:outline-none"
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {formatDeadline(opp.deadline)}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <button
                      type="button"
                      onClick={() =>
                        void toggleFeatured(opp.id, !opp.isFeatured)
                      }
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        opp.isFeatured
                          ? 'border-amber-300 bg-amber-50 text-amber-800'
                          : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${
                          opp.isFeatured ? 'fill-amber-500 text-amber-500' : ''
                        }`}
                      />
                      {opp.isFeatured ? 'Featured' : 'Standard'}
                    </button>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(opp)}
                        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        title="Edit opportunity"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(opp)}
                        className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                        title="Delete opportunity"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-xl font-bold text-slate-900">
                {editingId ? 'Edit Opportunity' : 'Add New Opportunity'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, title: e.target.value }))
                    }
                    placeholder="e.g. AWS Cloud Engineering Summer Internship"
                    className="cc-input"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Organization
                  </label>
                  <input
                    type="text"
                    required
                    value={form.organization}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, organization: e.target.value }))
                    }
                    placeholder="e.g. Amazon Web Services"
                    className="cc-input"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        category: e.target.value as OpportunityCategory,
                      }))
                    }
                    className="cc-input"
                  >
                    {OPPORTUNITY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Domain
                  </label>
                  <select
                    value={form.domain}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, domain: e.target.value }))
                    }
                    className="cc-input"
                  >
                    {OPPORTUNITY_DOMAINS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Duration
                  </label>
                  <input
                    type="text"
                    required
                    value={form.duration}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, duration: e.target.value }))
                    }
                    placeholder="e.g. 12 Weeks"
                    className="cc-input"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Type
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        type: e.target.value as OpportunityType,
                      }))
                    }
                    className="cc-input"
                  >
                    <option value="Free">Free</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Mode
                  </label>
                  <select
                    value={form.mode}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        mode: e.target.value as OpportunityMode,
                      }))
                    }
                    className="cc-input"
                  >
                    <option value="Online">Online</option>
                    <option value="Offline">Offline</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Deadline
                  </label>
                  <input
                    type="date"
                    required
                    value={form.deadline}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, deadline: e.target.value }))
                    }
                    className="cc-input"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Location (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.location || ''}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, location: e.target.value }))
                    }
                    placeholder="Remote / Seattle, WA"
                    className="cc-input"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Apply Link (Verified External URL)
                  </label>
                  <input
                    type="url"
                    required
                    value={form.applyLink}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, applyLink: e.target.value }))
                    }
                    placeholder="https://example.com/apply"
                    className="cc-input"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Eligibility
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ELIGIBILITY_OPTIONS.map((yr) => {
                      const active = form.eligibility.includes(yr);
                      return (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => toggleEligibility(yr)}
                          className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                            active
                              ? 'border-brand-600 bg-brand-600 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-700'
                          }`}
                        >
                          {yr}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Description
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={form.description}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, description: e.target.value }))
                    }
                    placeholder="Detailed overview, benefits, and requirements..."
                    className="cc-input"
                  />
                </div>

                <div className="flex items-center gap-5 sm:col-span-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(form.isFeatured)}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, isFeatured: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-brand-600"
                    />
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                    Mark as Featured
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(form.isVerified)}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, isVerified: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-brand-600"
                    />
                    Verified Apply Link
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="cc-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="cc-btn-primary px-6"
                >
                  {submitting
                    ? 'Saving...'
                    : editingId
                      ? 'Save Changes'
                      : 'Publish Opportunity'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
