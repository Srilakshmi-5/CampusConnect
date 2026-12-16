export type OpportunityCategory =
  | 'Internship'
  | 'Hackathon'
  | 'Workshop'
  | 'Certification'
  | 'Webinar'
  | 'Scholarship';

export type OpportunityType = 'Free' | 'Paid';
export type OpportunityMode = 'Online' | 'Offline' | 'Hybrid';
export type EligibilityYear = '1st Year' | '2nd Year' | '3rd Year' | '4th Year' | 'All';

export interface Opportunity {
  id: string;
  title: string;
  organization: string;
  category: OpportunityCategory;
  domain: string;
  duration: string;
  type: OpportunityType;
  mode: OpportunityMode;
  eligibility: EligibilityYear[];
  deadline: string; // ISO date string YYYY-MM-DD
  description: string;
  applyLink: string;
  isVerified: boolean;
  isFeatured: boolean;
  location?: string;
  stipendOrPrize?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OpportunityCreateInput {
  title: string;
  organization: string;
  category: OpportunityCategory;
  domain: string;
  duration: string;
  type: OpportunityType;
  mode: OpportunityMode;
  eligibility: EligibilityYear[];
  deadline: string;
  description: string;
  applyLink: string;
  isVerified?: boolean;
  isFeatured?: boolean;
  location?: string;
  stipendOrPrize?: string;
}

export type OpportunityUpdateInput = Partial<OpportunityCreateInput>;

export interface OpportunityFilters {
  search?: string;
  category?: OpportunityCategory | 'All';
  domain?: string;
  type?: OpportunityType | 'All';
  mode?: OpportunityMode | 'All';
  eligibility?: EligibilityYear | 'All';
  deadlineFilter?: 'All' | 'Upcoming' | 'Closing Soon';
  featuredOnly?: boolean;
}

export interface UserSavedItem {
  userId: string;
  opportunityId: string;
  savedAt: string;
  opportunity?: Opportunity;
}

export interface StudentProfile {
  userId: string;
  email: string;
  name: string;
  yearOfStudy: EligibilityYear;
  preferredDomains: string[];
  preferredCategories: OpportunityCategory[];
  recentlyViewedIds: string[];
  discoveredCount: number;
  deadlineRemindersEnabled: boolean;
  updatedAt: string;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export type UserRole = 'student' | 'admin';

export interface AuthUser {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  groups: string[];
  yearOfStudy?: EligibilityYear;
}

export const OPPORTUNITY_CATEGORIES: OpportunityCategory[] = [
  'Internship',
  'Hackathon',
  'Workshop',
  'Certification',
  'Webinar',
  'Scholarship',
];

export const OPPORTUNITY_DOMAINS: string[] = [
  'Python',
  'AI/ML',
  'Web Development',
  'Data Science',
  'Cloud',
  'Cybersecurity',
  'Mobile Dev',
  'UI/UX Design',
  'Blockchain',
  'DevOps',
];

export const ELIGIBILITY_OPTIONS: EligibilityYear[] = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'All',
];
