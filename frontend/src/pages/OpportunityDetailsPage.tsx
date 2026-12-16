import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  Bookmark,
  Building2,
  CalendarClock,
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react';
import type { Opportunity } from '@shared/types';
import { OpportunityCard } from '../components/OpportunityCard';
import { useAuth } from '../context/AuthContext';
import { useOpportunities } from '../context/OpportunityContext';
import { api } from '../services/api';
import {
  formatDeadline,
  getCategoryStyles,
  getDeadlineBadge,
  isEligibilityMatch,
} from '../utils/opportunityUtils';

export function OpportunityDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const {
    opportunities,
    savedIds,
    toggleSave,
    recordView,
    profile,
  } = useOpportunities();

  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;

    const fromCache = opportunities.find((o) => o.id === id);
    if (fromCache) {
      setOpportunity(fromCache);
      setLoading(false);
    } else {
      setLoading(true);
      api
        .getOpportunity(id)
        .then((data) => {
          if (active) setOpportunity(data);
        })
        .catch((err) => {
          if (active) {
            setError(
              err instanceof Error ? err.message : 'Opportunity not found.'
            );
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    if (isAuthenticated) {
      void recordView(id);
    }

    return () => {
      active = false;
    };
  }, [id, opportunities, isAuthenticated, recordView]);

  const related = useMemo(() => {
    if (!opportunity) return [];
    return opportunities
      .filter(
        (o) =>
          o.id !== opportunity.id &&
          (o.category === opportunity.category || o.domain === opportunity.domain)
      )
      .slice(0, 3);
  }, [opportunities, opportunity]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="cc-card animate-pulse p-8">
          <div className="h-6 w-32 rounded bg-slate-200" />
          <div className="mt-4 h-8 w-3/4 rounded bg-slate-200" />
          <div className="mt-3 h-4 w-1/3 rounded bg-slate-200" />
          <div className="mt-8 h-32 rounded bg-slate-200" />
        </div>
      </div>
    );
  }

  if (error || !opportunity) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">
          Opportunity Not Found
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {error || 'This listing may have been removed or expired.'}
        </p>
        <Link to="/explore" className="cc-btn-primary mt-6">
          <ArrowLeft className="h-4 w-4" />
          Back to Explore
        </Link>
      </div>
    );
  }

  const isSaved = savedIds.has(opportunity.id);
  const categoryStyle = getCategoryStyles(opportunity.category);
  const deadlineBadge = getDeadlineBadge(opportunity.deadline);
  const yearMatch =
    isAuthenticated &&
    profile?.yearOfStudy &&
    isEligibilityMatch(opportunity.eligibility, profile.yearOfStudy);

  const handleSave = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/opportunities/${opportunity.id}` } });
      return;
    }
    await toggleSave(opportunity.id);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/explore"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Explore Opportunities
      </Link>

      <article className="cc-card mt-5 p-6 sm:p-8">
        {/* Badges */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${categoryStyle.badge}`}
          >
            {opportunity.category}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            {opportunity.domain}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              opportunity.type === 'Free'
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            {opportunity.type}
          </span>
          {opportunity.isFeatured && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
              <Sparkles className="h-3.5 w-3.5" />
              Featured
            </span>
          )}
          {opportunity.isVerified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              <BadgeCheck className="h-3.5 w-3.5" />
              Verified External Link
            </span>
          )}
          {yearMatch && profile?.yearOfStudy !== 'All' && (
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              Eligible for your year ({profile?.yearOfStudy})
            </span>
          )}
        </div>

        {/* Title & Org */}
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          {opportunity.title}
        </h1>
        <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
          <Building2 className="h-4 w-4 text-slate-400" />
          {opportunity.organization}
        </div>

        {/* Key Metadata Grid */}
        <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex items-start gap-3">
            <CalendarClock className="mt-0.5 h-5 w-5 text-brand-600" />
            <div>
              <p className="text-xs font-medium text-slate-500">Deadline</p>
              <p
                className={`text-sm font-bold ${
                  deadlineBadge.urgent ? 'text-rose-600' : 'text-slate-900'
                }`}
              >
                {formatDeadline(opportunity.deadline)} ({deadlineBadge.label})
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 text-brand-600" />
            <div>
              <p className="text-xs font-medium text-slate-500">Duration</p>
              <p className="text-sm font-bold text-slate-900">
                {opportunity.duration}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Globe className="mt-0.5 h-5 w-5 text-brand-600" />
            <div>
              <p className="text-xs font-medium text-slate-500">Mode</p>
              <p className="text-sm font-bold text-slate-900">
                {opportunity.mode}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Users className="mt-0.5 h-5 w-5 text-brand-600" />
            <div>
              <p className="text-xs font-medium text-slate-500">Eligibility</p>
              <p className="text-sm font-bold text-slate-900">
                {opportunity.eligibility.join(', ')}
              </p>
            </div>
          </div>

          {opportunity.location && (
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 text-brand-600" />
              <div>
                <p className="text-xs font-medium text-slate-500">Location</p>
                <p className="text-sm font-bold text-slate-900">
                  {opportunity.location}
                </p>
              </div>
            </div>
          )}

          {opportunity.stipendOrPrize && (
            <div className="flex items-start gap-3">
              <Award className="mt-0.5 h-5 w-5 text-brand-600" />
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Stipend / Benefit
                </p>
                <p className="text-sm font-bold text-slate-900">
                  {opportunity.stipendOrPrize}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Description */}
        <div className="mt-7">
          <h2 className="text-lg font-bold text-slate-900">
            About This Opportunity
          </h2>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-base">
            {opportunity.description}
          </p>
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center">
          <a
            href={opportunity.applyLink}
            target="_blank"
            rel="noopener noreferrer"
            className="cc-btn-primary px-6 py-3 text-sm"
          >
            Apply Now on Official Site
            <ExternalLink className="h-4 w-4" />
          </a>

          <button
            type="button"
            onClick={handleSave}
            className={`cc-btn-secondary px-6 py-3 text-sm ${
              isSaved ? 'border-brand-300 bg-brand-50 text-brand-700' : ''
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
            {isSaved ? 'Saved to Bookmarks' : 'Save Opportunity'}
          </button>
        </div>
      </article>

      {/* Related Opportunities */}
      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-bold text-slate-900">
            Similar Opportunities
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
            {related.map((opp) => (
              <OpportunityCard key={opp.id} opportunity={opp} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
