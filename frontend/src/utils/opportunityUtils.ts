import type { EligibilityYear, Opportunity, OpportunityCategory } from '@shared/types';

export function getDaysUntilDeadline(deadlineIso: string): number {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const target = new Date(`${deadlineIso}T00:00:00Z`);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function isClosingSoon(deadlineIso: string, windowDays = 7): boolean {
  const days = getDaysUntilDeadline(deadlineIso);
  return days >= 0 && days <= windowDays;
}

export function isDeadlineUpcoming(deadlineIso: string): boolean {
  return getDaysUntilDeadline(deadlineIso) >= 0;
}

export function formatDeadline(deadlineIso: string): string {
  const date = new Date(`${deadlineIso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return deadlineIso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function getDeadlineBadge(deadlineIso: string): {
  label: string;
  urgent: boolean;
  expired: boolean;
} {
  const days = getDaysUntilDeadline(deadlineIso);
  if (days < 0) return { label: 'Closed', urgent: false, expired: true };
  if (days === 0) return { label: 'Closes today', urgent: true, expired: false };
  if (days === 1) return { label: '1 day left', urgent: true, expired: false };
  if (days <= 7) return { label: `${days} days left`, urgent: true, expired: false };
  return { label: `${days} days left`, urgent: false, expired: false };
}

export function isEligibilityMatch(
  opportunityEligibility: EligibilityYear[],
  studentYear?: EligibilityYear
): boolean {
  if (!studentYear || studentYear === 'All') return true;
  return (
    opportunityEligibility.includes('All') ||
    opportunityEligibility.includes(studentYear)
  );
}

export function getCategoryStyles(category: OpportunityCategory): {
  badge: string;
  accent: string;
  iconBg: string;
} {
  switch (category) {
    case 'Internship':
      return {
        badge: 'bg-blue-50 text-blue-700 border-blue-200',
        accent: 'text-blue-600',
        iconBg: 'bg-blue-100 text-blue-700',
      };
    case 'Hackathon':
      return {
        badge: 'bg-violet-50 text-violet-700 border-violet-200',
        accent: 'text-violet-600',
        iconBg: 'bg-violet-100 text-violet-700',
      };
    case 'Workshop':
      return {
        badge: 'bg-amber-50 text-amber-800 border-amber-200',
        accent: 'text-amber-600',
        iconBg: 'bg-amber-100 text-amber-700',
      };
    case 'Certification':
      return {
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        accent: 'text-emerald-600',
        iconBg: 'bg-emerald-100 text-emerald-700',
      };
    case 'Webinar':
      return {
        badge: 'bg-cyan-50 text-cyan-700 border-cyan-200',
        accent: 'text-cyan-600',
        iconBg: 'bg-cyan-100 text-cyan-700',
      };
    case 'Scholarship':
      return {
        badge: 'bg-rose-50 text-rose-700 border-rose-200',
        accent: 'text-rose-600',
        iconBg: 'bg-rose-100 text-rose-700',
      };
  }
}

export function sortOpportunitiesClosingSoon(items: Opportunity[]): Opportunity[] {
  return items
    .filter((o) => isClosingSoon(o.deadline))
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
}
