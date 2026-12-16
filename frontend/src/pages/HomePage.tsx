import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Flame,
  Search,
  Sparkles,
  Tag,
} from 'lucide-react';
import { CategoryCards } from '../components/CategoryCards';
import { CardGridSkeleton } from '../components/LoadingSkeleton';
import { OpportunityCard } from '../components/OpportunityCard';
import { useOpportunities } from '../context/OpportunityContext';
import { sortOpportunitiesClosingSoon } from '../utils/opportunityUtils';

export function HomePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  const { opportunities, isLoading, error, refreshOpportunities } =
    useOpportunities();

  const featuredOpportunities = useMemo(
    () => opportunities.filter((o) => o.isFeatured).slice(0, 3),
    [opportunities]
  );

  const closingSoonOpportunities = useMemo(
    () => sortOpportunitiesClosingSoon(opportunities).slice(0, 3),
    [opportunities]
  );

  const recentOpportunities = useMemo(
    () =>
      [...opportunities]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 6),
    [opportunities]
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/explore?search=${encodeURIComponent(trimmed)}` : '/explore');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-brand-100 bg-gradient-to-b from-brand-50 via-white to-slate-50">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-4 py-1.5 text-xs font-semibold text-brand-700 shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
              Discover Opportunities. Build Skills. Shape Your Future.
            </div>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              One Hub for Every{' '}
              <span className="text-brand-600">Student Opportunity</span>
            </h1>

            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
              Your next big opportunity is just one click away. Discover
              internships, hackathons, workshops and certifications to build your
              future.
            </p>

            {/* Prominent Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mx-auto mt-8 flex max-w-2xl flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-brand-900/5 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search internships, AI/ML, Python, AWS, hackathons..."
                  className="w-full rounded-xl bg-transparent py-2.5 pl-11 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button type="submit" className="cc-btn-primary px-6 py-3">
                Search
              </button>
            </form>

            {/* CTA Buttons */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link to="/explore" className="cc-btn-primary px-6 py-3 text-sm">
                Explore Opportunities
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/explore?type=Free"
                className="cc-btn-secondary px-5 py-3 text-sm"
              >
                <Tag className="h-4 w-4 text-emerald-600" />
                Browse Free Opportunities
              </Link>
              <Link
                to="/explore?deadlineFilter=Closing%20Soon"
                className="cc-btn-secondary px-5 py-3 text-sm"
              >
                <Clock className="h-4 w-4 text-rose-600" />
                Closing Soon
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6 lg:px-8">
        {error && (
          <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800 sm:flex-row">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void refreshOpportunities()}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Retry
            </button>
          </div>
        )}

        {/* Categories */}
        <section>
          <div className="mb-6 flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Browse by Category
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Jump directly into opportunities tailored to your career goals.
              </p>
            </div>
            <Link
              to="/explore"
              className="hidden text-sm font-semibold text-brand-600 hover:text-brand-700 sm:inline-flex items-center gap-1"
            >
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <CategoryCards opportunities={opportunities} />
        </section>

        {/* Closing Soon (MVP Special Feature) */}
        <section>
          <div className="mb-6 flex items-end justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
                <Flame className="h-3.5 w-3.5" />
                Closing Within 7 Days
              </div>
              <h2 className="mt-2 text-2xl font-bold text-slate-900">
                Closing Soon
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Don&apos;t miss out — submit your applications before deadlines expire.
              </p>
            </div>
            <Link
              to="/explore?deadlineFilter=Closing%20Soon"
              className="text-sm font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
            >
              See all urgent <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {isLoading ? (
            <CardGridSkeleton count={3} />
          ) : closingSoonOpportunities.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {closingSoonOpportunities.map((opp) => (
                <OpportunityCard key={opp.id} opportunity={opp} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              No deadlines closing within the next 7 days.
            </p>
          )}
        </section>

        {/* Featured Opportunities */}
        <section>
          <div className="mb-6 flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Featured Opportunities
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Handpicked high-impact programs verified by CampusConnect admins.
              </p>
            </div>
            <Link
              to="/explore"
              className="text-sm font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
            >
              Explore more <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {isLoading ? (
            <CardGridSkeleton count={3} />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {featuredOpportunities.map((opp) => (
                <OpportunityCard key={opp.id} opportunity={opp} />
              ))}
            </div>
          )}
        </section>

        {/* Recently Added Opportunities */}
        <section>
          <div className="mb-6 flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Recently Added
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Fresh listings added to help you stay ahead.
              </p>
            </div>
            <Link
              to="/explore"
              className="text-sm font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
            >
              All {opportunities.length} opportunities{' '}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {isLoading ? (
            <CardGridSkeleton count={6} />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {recentOpportunities.map((opp) => (
                <OpportunityCard key={opp.id} opportunity={opp} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
