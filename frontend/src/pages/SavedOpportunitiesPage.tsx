import { Link } from 'react-router-dom';
import { Bookmark, LogIn } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { OpportunityCard } from '../components/OpportunityCard';
import { useAuth } from '../context/AuthContext';
import { useOpportunities } from '../context/OpportunityContext';

export function SavedOpportunitiesPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { savedItems } = useOpportunities();

  if (authLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-14 text-center text-sm text-slate-500">
        Loading your saved opportunities...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="cc-card p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <Bookmark className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">
            Sign In to View Saved Opportunities
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Bookmark internships, hackathons, and scholarships to track their
            deadlines in your personal student workspace.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/login"
              state={{ from: '/saved' }}
              className="cc-btn-primary px-6 py-2.5"
            >
              <LogIn className="h-4 w-4" />
              Sign In / Create Account
            </Link>
            <Link to="/explore" className="cc-btn-secondary px-5 py-2.5">
              Continue Browsing
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const opportunities = savedItems
    .map((s) => s.opportunity)
    .filter((o): o is NonNullable<typeof o> => Boolean(o));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Saved Opportunities
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            You have {opportunities.length} bookmarked{' '}
            {opportunities.length === 1 ? 'opportunity' : 'opportunities'}.
          </p>
        </div>
        <Link to="/explore" className="cc-btn-secondary">
          Discover More
        </Link>
      </div>

      <div className="mt-8">
        {opportunities.length === 0 ? (
          <EmptyState
            title="No saved opportunities yet"
            description="Browse Explore Opportunities and click the bookmark icon on any listing to save it here."
            actionLabel="Explore Opportunities"
            onAction={() => {
              window.location.href = '/explore';
            }}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {opportunities.map((opp) => (
              <OpportunityCard key={opp.id} opportunity={opp} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
