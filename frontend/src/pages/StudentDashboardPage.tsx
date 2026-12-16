import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Bookmark,
  CalendarClock,
  Compass,
  Eye,
  Save,
  Sparkles,
  UserCog,
} from 'lucide-react';
import {
  ELIGIBILITY_OPTIONS,
  OPPORTUNITY_CATEGORIES,
  OPPORTUNITY_DOMAINS,
  type EligibilityYear,
  type Opportunity,
  type OpportunityCategory,
} from '@shared/types';
import { OpportunityCard } from '../components/OpportunityCard';
import { useAuth } from '../context/AuthContext';
import { useOpportunities } from '../context/OpportunityContext';
import {
  formatDeadline,
  getDeadlineBadge,
  isClosingSoon,
  isEligibilityMatch,
} from '../utils/opportunityUtils';

export function StudentDashboardPage() {
  const { user } = useAuth();
  const { opportunities, savedItems, profile, updateProfile } =
    useOpportunities();

  const [name, setName] = useState(user?.name || '');
  const [yearOfStudy, setYearOfStudy] = useState<EligibilityYear>('All');
  const [preferredDomains, setPreferredDomains] = useState<string[]>([]);
  const [preferredCategories, setPreferredCategories] = useState<
    OpportunityCategory[]
  >([]);
  const [remindersEnabled, setRemindersEnabled] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setYearOfStudy(profile.yearOfStudy);
      setPreferredDomains(profile.preferredDomains);
      setPreferredCategories(profile.preferredCategories);
      setRemindersEnabled(profile.deadlineRemindersEnabled);
    }
  }, [profile]);

  const savedOpportunities = useMemo(
    () =>
      savedItems
        .map((s) => s.opportunity)
        .filter((o): o is Opportunity => Boolean(o)),
    [savedItems]
  );

  const upcomingDeadlines = useMemo(() => {
    const source =
      savedOpportunities.length > 0 ? savedOpportunities : opportunities;
    return [...source]
      .filter((o) => isClosingSoon(o.deadline, 14))
      .sort((a, b) => a.deadline.localeCompare(b.deadline))
      .slice(0, 5);
  }, [savedOpportunities, opportunities]);

  const recentlyViewed = useMemo(() => {
    if (!profile?.recentlyViewedIds?.length) return [];
    const map = new Map(opportunities.map((o) => [o.id, o]));
    return profile.recentlyViewedIds
      .map((id) => map.get(id))
      .filter((o): o is Opportunity => Boolean(o))
      .slice(0, 3);
  }, [profile, opportunities]);

  const recommendations = useMemo(() => {
    const year = profile?.yearOfStudy || yearOfStudy;
    const domains = new Set(
      (profile?.preferredDomains || preferredDomains).map((d) =>
        d.toLowerCase()
      )
    );
    const categories = new Set(
      profile?.preferredCategories || preferredCategories
    );

    return opportunities
      .filter((o) => {
        const yearOk = isEligibilityMatch(o.eligibility, year);
        const domainOk =
          domains.size === 0 || domains.has(o.domain.toLowerCase());
        const catOk = categories.size === 0 || categories.has(o.category);
        return yearOk && (domainOk || catOk);
      })
      .slice(0, 3);
  }, [
    opportunities,
    profile,
    yearOfStudy,
    preferredDomains,
    preferredCategories,
  ]);

  const toggleDomain = (domain: string) => {
    setPreferredDomains((prev) =>
      prev.includes(domain)
        ? prev.filter((d) => d !== domain)
        : [...prev, domain]
    );
  };

  const toggleCategory = (cat: OpportunityCategory) => {
    setPreferredCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      await updateProfile({
        name,
        yearOfStudy,
        preferredDomains,
        preferredCategories,
        deadlineRemindersEnabled: remindersEnabled,
      });
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Student Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Welcome back, <span className="font-semibold">{profile?.name || user?.name}</span>.
            Track your saved opportunities, deadlines, and personalized matches.
          </p>
        </div>
        <Link to="/explore" className="cc-btn-primary">
          <Compass className="h-4 w-4" />
          Explore More
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="cc-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Opportunities Discovered
            </span>
            <Eye className="h-5 w-5 text-brand-600" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">
            {profile?.discoveredCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Out of {opportunities.length} active listings
          </p>
        </div>

        <div className="cc-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Saved Opportunities
            </span>
            <Bookmark className="h-5 w-5 text-brand-600" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">
            {savedOpportunities.length}
          </p>
          <Link
            to="/saved"
            className="mt-1 inline-block text-xs font-semibold text-brand-600 hover:underline"
          >
            View bookmarks →
          </Link>
        </div>

        <div className="cc-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Upcoming Deadlines
            </span>
            <CalendarClock className="h-5 w-5 text-rose-600" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">
            {upcomingDeadlines.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Closing within 14 days</p>
        </div>

        <div className="cc-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Personalized Matches
            </span>
            <Sparkles className="h-5 w-5 text-amber-500" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900">
            {recommendations.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Tailored for {profile?.yearOfStudy || 'All'}
          </p>
        </div>
      </div>

      {/* Upcoming Deadlines + Preferences */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
        {/* Upcoming Deadlines */}
        <section className="cc-card p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Bell className="h-5 w-5 text-rose-600" />
              Upcoming Deadlines
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {savedOpportunities.length > 0 ? 'Saved' : 'All'}
            </span>
          </div>

          {upcomingDeadlines.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No urgent deadlines in the next 14 days.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {upcomingDeadlines.map((opp) => {
                const badge = getDeadlineBadge(opp.deadline);
                return (
                  <li key={opp.id} className="py-3">
                    <Link
                      to={`/opportunities/${opp.id}`}
                      className="block text-sm font-semibold text-slate-900 hover:text-brand-600"
                    >
                      {opp.title}
                    </Link>
                    <div className="mt-1 flex items-center justify-between text-xs">
                      <span className="text-slate-500">{opp.organization}</span>
                      <span
                        className={`font-semibold ${
                          badge.urgent ? 'text-rose-600' : 'text-slate-700'
                        }`}
                      >
                        {formatDeadline(opp.deadline)} ({badge.label})
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Profile & Preferences */}
        <section className="cc-card p-6 lg:col-span-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <UserCog className="h-5 w-5 text-brand-600" />
            Profile & Preferences
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Customize your academic year and target domains to power eligibility
            matching and recommendations.
          </p>

          <form onSubmit={handleSavePreferences} className="mt-5 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Display Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="cc-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Year of Study
                </label>
                <select
                  value={yearOfStudy}
                  onChange={(e) =>
                    setYearOfStudy(e.target.value as EligibilityYear)
                  }
                  className="cc-input"
                >
                  {ELIGIBILITY_OPTIONS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-700">
                Preferred Domains
              </label>
              <div className="flex flex-wrap gap-2">
                {OPPORTUNITY_DOMAINS.map((domain) => {
                  const selected = preferredDomains.includes(domain);
                  return (
                    <button
                      key={domain}
                      type="button"
                      onClick={() => toggleDomain(domain)}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        selected
                          ? 'border-brand-600 bg-brand-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {domain}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-700">
                Preferred Categories
              </label>
              <div className="flex flex-wrap gap-2">
                {OPPORTUNITY_CATEGORIES.map((cat) => {
                  const selected = preferredCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        selected
                          ? 'border-brand-600 bg-brand-50 text-brand-700'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={remindersEnabled}
                  onChange={(e) => setRemindersEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                Enable deadline reminder highlights
              </label>

              <button
                type="submit"
                disabled={savingPrefs}
                className="cc-btn-primary px-5 py-2 text-xs"
              >
                <Save className="h-3.5 w-3.5" />
                {savingPrefs ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Personalized Recommendations */}
      <section>
        <h2 className="text-xl font-bold text-slate-900">
          Recommended For You
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Matched to your academic year and domain interests.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-3">
          {recommendations.map((opp) => (
            <OpportunityCard key={opp.id} opportunity={opp} />
          ))}
        </div>
      </section>

      {/* Recently Viewed Opportunities */}
      <section>
        <h2 className="text-xl font-bold text-slate-900">
          Recently Viewed Opportunities
        </h2>
        {recentlyViewed.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            Open any opportunity details page to start tracking your recently
            viewed history.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-3">
            {recentlyViewed.map((opp) => (
              <OpportunityCard key={opp.id} opportunity={opp} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
