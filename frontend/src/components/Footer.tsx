import { Link } from 'react-router-dom';
import { Cloud, GraduationCap } from 'lucide-react';
import { OPPORTUNITY_CATEGORIES } from '@shared/types';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="text-lg font-extrabold text-slate-900">
                Campus<span className="text-brand-600">Connect</span>
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600">
              Discover Opportunities. Build Skills. Shape Your Future. A unified hub
              built for college students to find verified internships, hackathons,
              workshops, certifications, webinars, and scholarships.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
              <Cloud className="h-3.5 w-3.5" />
              Powered by AWS Serverless Architecture
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/explore" className="hover:text-brand-600">
                  Explore Opportunities
                </Link>
              </li>
              <li>
                <Link
                  to="/explore?deadlineFilter=Closing%20Soon"
                  className="hover:text-brand-600"
                >
                  Closing Soon
                </Link>
              </li>
              <li>
                <Link to="/saved" className="hover:text-brand-600">
                  Saved Opportunities
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-brand-600">
                  Student Dashboard
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-brand-600">
                  About & Contact
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Categories
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              {OPPORTUNITY_CATEGORIES.map((category) => (
                <li key={category}>
                  <Link
                    to={`/explore?category=${encodeURIComponent(category)}`}
                    className="hover:text-brand-600"
                  >
                    {category}s
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} CampusConnect — Student Opportunity Hub.</p>
          <p>React + TypeScript + Tailwind CSS • S3 • CloudFront • API Gateway • Lambda • DynamoDB • Cognito</p>
        </div>
      </div>
    </footer>
  );
}
