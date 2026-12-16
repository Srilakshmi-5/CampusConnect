import {
  ELIGIBILITY_OPTIONS,
  OPPORTUNITY_CATEGORIES,
  type EligibilityYear,
  type OpportunityCategory,
  type OpportunityCreateInput,
  type OpportunityMode,
  type OpportunityType,
  type OpportunityUpdateInput,
} from '../../../shared/types';

const VALID_TYPES: OpportunityType[] = ['Free', 'Paid'];
const VALID_MODES: OpportunityMode[] = ['Online', 'Offline', 'Hybrid'];

export function isValidExternalUrl(urlString: string): boolean {
  try {
    const parsed = new URL(urlString);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidIsoDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const d = new Date(`${dateStr}T00:00:00Z`);
  return !Number.isNaN(d.getTime());
}

export function validateCreateOpportunity(
  payload: unknown
): { valid: true; data: OpportunityCreateInput } | { valid: false; errors: string[] } {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, errors: ['Request body must be a JSON object'] };
  }

  const p = payload as Record<string, unknown>;
  const errors: string[] = [];

  if (typeof p.title !== 'string' || p.title.trim().length < 3) {
    errors.push('Title must be at least 3 characters.');
  }
  if (typeof p.organization !== 'string' || p.organization.trim().length < 2) {
    errors.push('Organization must be at least 2 characters.');
  }
  if (!OPPORTUNITY_CATEGORIES.includes(p.category as OpportunityCategory)) {
    errors.push(`Category must be one of: ${OPPORTUNITY_CATEGORIES.join(', ')}`);
  }
  if (typeof p.domain !== 'string' || p.domain.trim().length < 2) {
    errors.push('Domain is required.');
  }
  if (typeof p.duration !== 'string' || p.duration.trim().length < 2) {
    errors.push('Duration is required.');
  }
  if (!VALID_TYPES.includes(p.type as OpportunityType)) {
    errors.push('Type must be Free or Paid.');
  }
  if (!VALID_MODES.includes(p.mode as OpportunityMode)) {
    errors.push('Mode must be Online, Offline, or Hybrid.');
  }
  if (
    !Array.isArray(p.eligibility) ||
    p.eligibility.length === 0 ||
    !p.eligibility.every((e) => ELIGIBILITY_OPTIONS.includes(e as EligibilityYear))
  ) {
    errors.push('Eligibility must be a non-empty array of valid academic years.');
  }
  if (typeof p.deadline !== 'string' || !isValidIsoDate(p.deadline)) {
    errors.push('Deadline must be a valid date in YYYY-MM-DD format.');
  }
  if (typeof p.description !== 'string' || p.description.trim().length < 15) {
    errors.push('Description must be at least 15 characters.');
  }
  if (typeof p.applyLink !== 'string' || !isValidExternalUrl(p.applyLink)) {
    errors.push('Apply Link must be a valid http:// or https:// URL.');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      title: (p.title as string).trim(),
      organization: (p.organization as string).trim(),
      category: p.category as OpportunityCategory,
      domain: (p.domain as string).trim(),
      duration: (p.duration as string).trim(),
      type: p.type as OpportunityType,
      mode: p.mode as OpportunityMode,
      eligibility: p.eligibility as EligibilityYear[],
      deadline: p.deadline as string,
      description: (p.description as string).trim(),
      applyLink: (p.applyLink as string).trim(),
      isVerified: typeof p.isVerified === 'boolean' ? p.isVerified : true,
      isFeatured: typeof p.isFeatured === 'boolean' ? p.isFeatured : false,
      location: typeof p.location === 'string' ? p.location.trim() : undefined,
      stipendOrPrize:
        typeof p.stipendOrPrize === 'string' ? p.stipendOrPrize.trim() : undefined,
    },
  };
}

export function validateUpdateOpportunity(
  payload: unknown
): { valid: true; data: OpportunityUpdateInput } | { valid: false; errors: string[] } {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, errors: ['Request body must be a JSON object'] };
  }

  const p = payload as Record<string, unknown>;
  const errors: string[] = [];
  const data: OpportunityUpdateInput = {};

  if (p.title !== undefined) {
    if (typeof p.title !== 'string' || p.title.trim().length < 3) {
      errors.push('Title must be at least 3 characters.');
    } else {
      data.title = p.title.trim();
    }
  }
  if (p.organization !== undefined) {
    if (typeof p.organization !== 'string' || p.organization.trim().length < 2) {
      errors.push('Organization must be at least 2 characters.');
    } else {
      data.organization = p.organization.trim();
    }
  }
  if (p.category !== undefined) {
    if (!OPPORTUNITY_CATEGORIES.includes(p.category as OpportunityCategory)) {
      errors.push('Invalid category.');
    } else {
      data.category = p.category as OpportunityCategory;
    }
  }
  if (p.domain !== undefined) {
    if (typeof p.domain !== 'string' || p.domain.trim().length < 2) {
      errors.push('Invalid domain.');
    } else {
      data.domain = p.domain.trim();
    }
  }
  if (p.duration !== undefined) {
    if (typeof p.duration !== 'string' || p.duration.trim().length < 2) {
      errors.push('Invalid duration.');
    } else {
      data.duration = p.duration.trim();
    }
  }
  if (p.type !== undefined) {
    if (!VALID_TYPES.includes(p.type as OpportunityType)) {
      errors.push('Type must be Free or Paid.');
    } else {
      data.type = p.type as OpportunityType;
    }
  }
  if (p.mode !== undefined) {
    if (!VALID_MODES.includes(p.mode as OpportunityMode)) {
      errors.push('Mode must be Online, Offline, or Hybrid.');
    } else {
      data.mode = p.mode as OpportunityMode;
    }
  }
  if (p.eligibility !== undefined) {
    if (
      !Array.isArray(p.eligibility) ||
      p.eligibility.length === 0 ||
      !p.eligibility.every((e) => ELIGIBILITY_OPTIONS.includes(e as EligibilityYear))
    ) {
      errors.push('Eligibility must be a non-empty array of valid academic years.');
    } else {
      data.eligibility = p.eligibility as EligibilityYear[];
    }
  }
  if (p.deadline !== undefined) {
    if (typeof p.deadline !== 'string' || !isValidIsoDate(p.deadline)) {
      errors.push('Deadline must be YYYY-MM-DD.');
    } else {
      data.deadline = p.deadline;
    }
  }
  if (p.description !== undefined) {
    if (typeof p.description !== 'string' || p.description.trim().length < 15) {
      errors.push('Description must be at least 15 characters.');
    } else {
      data.description = p.description.trim();
    }
  }
  if (p.applyLink !== undefined) {
    if (typeof p.applyLink !== 'string' || !isValidExternalUrl(p.applyLink)) {
      errors.push('Apply Link must be a valid http:// or https:// URL.');
    } else {
      data.applyLink = p.applyLink.trim();
    }
  }
  if (p.isVerified !== undefined) {
    data.isVerified = Boolean(p.isVerified);
  }
  if (p.isFeatured !== undefined) {
    data.isFeatured = Boolean(p.isFeatured);
  }
  if (p.location !== undefined && typeof p.location === 'string') {
    data.location = p.location.trim();
  }
  if (p.stipendOrPrize !== undefined && typeof p.stipendOrPrize === 'string') {
    data.stipendOrPrize = p.stipendOrPrize.trim();
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }
  return { valid: true, data };
}
