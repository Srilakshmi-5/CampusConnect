import { Link } from 'react-router-dom';
import {
  Award,
  Briefcase,
  Code2,
  GraduationCap,
  Video,
  Wrench,
} from 'lucide-react';
import type { Opportunity, OpportunityCategory } from '@shared/types';
import { getCategoryStyles } from '../utils/opportunityUtils';

const CATEGORY_META: Array<{
  category: OpportunityCategory;
  plural: string;
  description: string;
  icon: typeof Briefcase;
}> = [
  {
    category: 'Internship',
    plural: 'Internships',
    description: 'Summer & semester engineering roles',
    icon: Briefcase,
  },
  {
    category: 'Hackathon',
    plural: 'Hackathons',
    description: 'Build projects & win prizes',
    icon: Code2,
  },
  {
    category: 'Workshop',
    plural: 'Workshops',
    description: 'Hands-on skill bootcamps',
    icon: Wrench,
  },
  {
    category: 'Certification',
    plural: 'Certifications',
    description: 'Industry credentials & grants',
    icon: Award,
  },
  {
    category: 'Webinar',
    plural: 'Webinars',
    description: 'Live tech talks & mentorship',
    icon: Video,
  },
  {
    category: 'Scholarship',
    plural: 'Scholarships',
    description: 'Tuition & conference funding',
    icon: GraduationCap,
  },
];

export function CategoryCards({ opportunities }: { opportunities: Opportunity[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {CATEGORY_META.map((item) => {
        const Icon = item.icon;
        const count = opportunities.filter(
          (o) => o.category === item.category
        ).length;
        const styles = getCategoryStyles(item.category);

        return (
          <Link
            key={item.category}
            to={`/explore?category=${encodeURIComponent(item.category)}`}
            className="cc-card-hover group flex flex-col justify-between p-4"
          >
            <div>
              <div
                className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${styles.iconBg}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-slate-900 group-hover:text-brand-600">
                {item.plural}
              </h3>
              <p className="mt-1 text-xs text-slate-500">{item.description}</p>
            </div>
            <p className="mt-3 text-xs font-semibold text-brand-600">
              {count} available →
            </p>
          </Link>
        );
      })}
    </div>
  );
}
