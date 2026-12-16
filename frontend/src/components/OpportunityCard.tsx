import { Link, useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  Bookmark,
  Building2,
  CalendarClock,
  ExternalLink,
  Globe,
  Sparkles,
  Users,
} from 'lucide-react';
import type { Opportunity } from '@shared/types';
import { useAuth } from '../context/AuthContext';
import { useOpportunities } from '../context/OpportunityContext';
import {
  formatDeadline,
  getCategoryStyles,
  getDeadlineBadge,
  isEligibilityMatch,
} from '../utils/opportunityUtils';

interface OpportunityCardProps {
  opportunity: Opportunity;
  layout?: 'grid' | 'list';
}

export function OpportunityCard({
  opportunity,
  layout = 'grid',
}: OpportunityCardProps) {
  const { isAuthenticated } = useAuth();
  const { savedIds, toggleSave, profile } = useOpportunities();
  const navigate = useNavigate();

  const isSaved = savedIds.has(opportunity.id);
  const categoryStyle = getCategoryStyles(opportunity.category);
  const deadlineBadge = getDeadlineBadge(opportunity.deadline);
  const matchedForStudent =
    isAuthenticated &&
    profile?.yearOfStudy &&
    profile.yearOfStudy !== 'All' &&
    isEligibilityMatch(opportunity.eligibility, profile.yearOfStudy);

  const handleBookmarkClick = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/opportunities/${opportunity.id}` } });
      return;
    }
    await toggleSave(opportunity.id);
  };

  if (layout === 'list') {
    return (
      <article className="cc-card-hover flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${categoryStyle.badge}`}
            >
              {opportunity.category}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              {opportunity.domain}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                opportunity.type === 'Free'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {opportunity.type}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              <Globe className="h-3 w-3" />
              {opportunity.mode}
            </span>
            {opportunity.isFeatured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                <Sparkles className="h-3 w-3" />
                Featured
              </span>
            )}
            {matchedForStudent && (
              <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                Matches {profile.yearOfStudy}
              </span>
            )}
          </div>

          <Link
            to={`/opportunities/${opportunity.id}`}
            className="mt-2 block text-lg font-bold text-slate-900 hover:text-brand-600"
          >
            {opportunity.title}
          </Link>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1 font-medium text-slate-700">
              <Building2 className="h-3.5 w-3.5 text-slate-400" />
              {opportunity.organization}
              {opportunity.isVerified && (
                <BadgeCheck
                  className="h-3.5 w-3.5 text-brand-600"
                  aria-label="Verified link"
                />
              )}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5 text-slate-400" />
              {opportunity.eligibility.join(', ')}
            </span>
            <span
              className={`inline-flex items-center gap-1 font-medium ${
                deadlineBadge.urgent ? 'text-rose-600' : 'text-slate-600'
              }`}
            >
              <CalendarClock className="h-3.5 w-3.5" />
              Due {formatDeadline(opportunity.deadline)} ({deadlineBadge.label})
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleBookmarkClick}
            className={`rounded-xl border p-2.5 transition ${
              isSaved
                ? 'border-brand-200 bg-brand-50 text-brand-700'
                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
            aria-label={isSaved ? 'Remove bookmark' : 'Save opportunity'}
            title={isSaved ? 'Saved' : 'Save opportunity'}
          >
            <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
          <Link
            to={`/opportunities/${opportunity.id}`}
            className="cc-btn-secondary px-3.5 py-2 text-xs"
          >
            Details
          </Link>
          <a
            href={opportunity.applyLink}
            target="_blank"
            rel="noopener noreferrer"
            className="cc-btn-primary px-4 py-2 text-xs"
          >
            Apply Now
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </article>
    );
  }

  return (
    <article className="cc-card-hover flex h-full flex-col justify-between p-5">
      <div>
        {/* Top Row: Category + Bookmark */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${categoryStyle.badge}`}
            >
              {opportunity.category}
            </span>
            {opportunity.isFeatured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 border border-amber-200">
                <Sparkles className="h-3 w-3" />
                Featured
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleBookmarkClick}
            className={`rounded-lg p-1.5 transition ${
              isSaved
                ? 'bg-brand-50 text-brand-600'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
            }`}
            aria-label={isSaved ? 'Remove bookmark' : 'Save opportunity'}
            title={isSaved ? 'Saved' : 'Save opportunity'}
          >
            <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Title + Org */}
        <Link
          to={`/opportunities/${opportunity.id}`}
          className="mt-3 block text-base font-bold leading-snug text-slate-900 hover:text-brand-600 line-clamp-2"
        >
          {opportunity.title}
        </Link>

        <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate">{opportunity.organization}</span>
          {opportunity.isVerified && (
            <BadgeCheck
              className="h-3.5 w-3.5 shrink-0 text-brand-600"
              aria-label="Verified link"
            />
          )}
        </div>

        {/* Badges */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
            {opportunity.domain}
          </span>
          <span
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
              opportunity.type === 'Free'
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            {opportunity.type}
          </span>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
            {opportunity.mode}
          </span>
          {matchedForStudent && (
            <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
              Match: {profile.yearOfStudy}
            </span>
          )}
        </div>

        {/* Metadata rows */}
        <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-slate-500">
              <Users className="h-3.5 w-3.5" />
              Eligibility:
            </span>
            <span className="font-medium text-slate-700 truncate max-w-[170px]">
              {opportunity.eligibility.join(', ')}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-slate-500">
              <CalendarClock className="h-3.5 w-3.5" />
              Deadline:
            </span>
            <span
              className={`font-semibold ${
                deadlineBadge.urgent
                  ? 'text-rose-600'
                  : deadlineBadge.expired
                    ? 'text-slate-400'
                    : 'text-slate-800'
              }`}
            >
              {formatDeadline(opportunity.deadline)} • {deadlineBadge.label}
            </span>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="mt-4 flex items-center gap-2 pt-2">
        <Link
          to={`/opportunities/${opportunity.id}`}
          className="cc-btn-secondary flex-1 justify-center px-3 py-2 text-xs"
        >
          View Details
        </Link>
        <a
          href={opportunity.applyLink}
          target="_blank"
          rel="noopener noreferrer"
          className="cc-btn-primary flex-1 justify-center px-3 py-2 text-xs"
        >
          Apply Now
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </article>
  );
}
