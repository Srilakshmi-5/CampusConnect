import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Filter,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  ELIGIBILITY_OPTIONS,
  OPPORTUNITY_CATEGORIES,
  OPPORTUNITY_DOMAINS,
  type EligibilityYear,
  type OpportunityCategory,
  type OpportunityMode,
  type OpportunityType,
} from '@shared/types';
import { EmptyState } from '../components/EmptyState';
import { CardGridSkeleton } from '../components/LoadingSkeleton';
import { OpportunityCard } from '../components/OpportunityCard';
import { useAuth } from '../context/AuthContext';
import { useOpportunities } from '../context/OpportunityContext';
import {
  isClosingSoon,
  isDeadlineUpcoming,
  isEligibilityMatch,
} from '../utils/opportunityUtils';

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { opportunities, isLoading, error, profile } = useOpportunities();
  const { isAuthenticated } = useAuth();

  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState<OpportunityCategory | 'All'>(
    (searchParams.get('category') as OpportunityCategory) || 'All'
  );
  const [domain, setDomain] = useState<string>(
    searchParams.get('domain') || 'All'
  );
  const [type, setType] = useState<OpportunityType | 'All'>(
    (searchParams.get('type') as OpportunityType) || 'All'
  );
  const [mode, setMode] = useState<OpportunityMode | 'All'>(
    (searchParams.get('mode') as OpportunityMode) || 'All'
  );
  const [eligibility, setEligibility] = useState<EligibilityYear | 'All'>(
    (searchParams.get('eligibility') as EligibilityYear) || 'All'
  );
  const [deadlineFilter, setDeadlineFilter] = useState<
    'All' | 'Upcoming' | 'Closing Soon'
  >(
    (searchParams.get('deadlineFilter') as
      | 'All'
      | 'Upcoming'
      | 'Closing Soon') || 'All'
  );

  // Sync URL params when navigating from category cards / footer
  useEffect(() => {
    setSearch(searchParams.get('search') || '');
    setCategory((searchParams.get('category') as OpportunityCategory) || 'All');
    setDomain(searchParams.get('domain') || 'All');
    setType((searchParams.get('type') as OpportunityType) || 'All');
    setMode((searchParams.get('mode') as OpportunityMode) || 'All');
    setEligibility(
      (searchParams.get('eligibility') as EligibilityYear) || 'All'
    );
    setDeadlineFilter(
      (searchParams.get('deadlineFilter') as
        | 'All'
        | 'Upcoming'
        | 'Closing Soon') || 'All'
    );
  }, [searchParams]);

  const updateUrlParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'All') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setDomain('All');
    setType('All');
    setMode('All');
    setEligibility('All');
    setDeadlineFilter('All');
    setSearchParams({}, { replace: true });
  };

  const availableDomains = useMemo(() => {
    const set = new Set<string>(OPPORTUNITY_DOMAINS);
    opportunities.forEach((o) => set.add(o.domain));
    return Array.from(set).sort();
  }, [opportunities]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return opportunities.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (domain !== 'All' && item.domain.toLowerCase() !== domain.toLowerCase()) {
        return false;
      }
      if (type !== 'All' && item.type !== type) return false;
      if (mode !== 'All' && item.mode !== mode) return false;
      if (
        eligibility !== 'All' &&
        !isEligibilityMatch(item.eligibility, eligibility)
      ) {
        return false;
      }
      if (deadlineFilter === 'Closing Soon' && !isClosingSoon(item.deadline)) {
        return false;
      }
      if (deadlineFilter === 'Upcoming' && !isDeadlineUpcoming(item.deadline)) {
        return false;
      }
      if (q) {
        const text = `${item.title} ${item.organization} ${item.domain} ${item.category} ${item.description}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [
    opportunities,
    search,
    category,
    domain,
    type,
    mode,
    eligibility,
    deadlineFilter,
  ]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    category !== 'All' ||
    domain !== 'All' ||
    type !== 'All' ||
    mode !== 'All' ||
    eligibility !== 'All' ||
    deadlineFilter !== 'All';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Explore Opportunities
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Filter verified internships, hackathons, workshops, certifications,
            webinars, and scholarships.
          </p>
        </div>

        {/* Grid/List toggle */}
        <div className="inline-flex items-center gap-1 self-start rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setLayout('grid')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              layout === 'grid'
                ? 'bg-brand-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Grid
          </button>
          <button
            type="button"
            onClick={() => setLayout('list')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              layout === 'list'
                ? 'bg-brand-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            List
          </button>
        </div>
      </div>

      {/* Filter Panel */}
      <section className="cc-card mt-6 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <Filter className="h-4 w-4 text-brand-600" />
            Search & Filters
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Quick chips */}
            <button
              type="button"
              onClick={() => {
                const next = type === 'Free' ? 'All' : 'Free';
                setType(next);
                updateUrlParam('type', next);
              }}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                type === 'Free'
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              Free Only
            </button>
            <button
              type="button"
              onClick={() => {
                const next =
                  deadlineFilter === 'Closing Soon' ? 'All' : 'Closing Soon';
                setDeadlineFilter(next);
                updateUrlParam('deadlineFilter', next);
              }}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                deadlineFilter === 'Closing Soon'
                  ? 'border-rose-600 bg-rose-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              Closing Soon
            </button>
            {isAuthenticated && profile?.yearOfStudy && profile.yearOfStudy !== 'All' && (
              <button
                type="button"
                onClick={() => {
                  const next =
                    eligibility === profile.yearOfStudy
                      ? 'All'
                      : profile.yearOfStudy;
                  setEligibility(next);
                  updateUrlParam('eligibility', next);
                }}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  eligibility === profile.yearOfStudy
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                Match My Year ({profile.yearOfStudy})
              </button>
            )}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Inputs Grid */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                updateUrlParam('search', e.target.value);
              }}
              placeholder="Search title, organization, skills..."
              className="cc-input pl-10"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => {
              const val = e.target.value as OpportunityCategory | 'All';
              setCategory(val);
              updateUrlParam('category', val);
            }}
            className="cc-input"
          >
            <option value="All">All Categories</option>
            {OPPORTUNITY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by domain"
            value={domain}
            onChange={(e) => {
              setDomain(e.target.value);
              updateUrlParam('domain', e.target.value);
            }}
            className="cc-input"
          >
            <option value="All">All Domains</option>
            {availableDomains.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by type"
            value={type}
            onChange={(e) => {
              const val = e.target.value as OpportunityType | 'All';
              setType(val);
              updateUrlParam('type', val);
            }}
            className="cc-input"
          >
            <option value="All">Free & Paid</option>
            <option value="Free">Free Only</option>
            <option value="Paid">Paid</option>
          </select>

          <select
            aria-label="Filter by mode"
            value={mode}
            onChange={(e) => {
              const val = e.target.value as OpportunityMode | 'All';
              setMode(val);
              updateUrlParam('mode', val);
            }}
            className="cc-input"
          >
            <option value="All">All Modes</option>
            <option value="Online">Online</option>
            <option value="Offline">Offline</option>
            <option value="Hybrid">Hybrid</option>
          </select>

          <select
            aria-label="Filter by eligibility"
            value={eligibility}
            onChange={(e) => {
              const val = e.target.value as EligibilityYear | 'All';
              setEligibility(val);
              updateUrlParam('eligibility', val);
            }}
            className="cc-input"
          >
            <option value="All">All Academic Years</option>
            {ELIGIBILITY_OPTIONS.filter((e) => e !== 'All').map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by deadline"
            value={deadlineFilter}
            onChange={(e) => {
              const val = e.target.value as 'All' | 'Upcoming' | 'Closing Soon';
              setDeadlineFilter(val);
              updateUrlParam('deadlineFilter', val);
            }}
            className="cc-input"
          >
            <option value="All">All Deadlines</option>
            <option value="Upcoming">Upcoming Deadlines</option>
            <option value="Closing Soon">Closing Soon (≤ 7 days)</option>
          </select>
        </div>
      </section>

      {/* Results count */}
      <div className="mt-6 flex items-center justify-between text-sm text-slate-600">
        <span>
          Showing <strong className="text-slate-900">{filtered.length}</strong>{' '}
          {filtered.length === 1 ? 'opportunity' : 'opportunities'}
        </span>
      </div>

      {/* Results Grid / List */}
      <div className="mt-4">
        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {isLoading ? (
          <CardGridSkeleton count={6} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No matching opportunities found"
            description="Try broadening your search keyword or clearing a few active filters."
            actionLabel="Clear All Filters"
            onAction={resetFilters}
          />
        ) : layout === 'grid' ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((opp) => (
              <OpportunityCard key={opp.id} opportunity={opp} layout="grid" />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((opp) => (
              <OpportunityCard key={opp.id} opportunity={opp} layout="list" />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
