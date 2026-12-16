import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import {
  ELIGIBILITY_OPTIONS,
  OPPORTUNITY_CATEGORIES,
  type EligibilityYear,
  type OpportunityCategory,
  type StudentProfile,
} from '../../../shared/types';
import { db } from '../db/client';
import { getAuthUser } from '../utils/auth';
import { log } from '../utils/logger';
import { errorResponse, successResponse } from '../utils/response';

function createDefaultProfile(userId: string, email: string, name: string): StudentProfile {
  return {
    userId,
    email,
    name,
    yearOfStudy: 'All',
    preferredDomains: ['Web Development', 'AI/ML', 'Cloud'],
    preferredCategories: ['Internship', 'Hackathon'],
    recentlyViewedIds: [],
    discoveredCount: 0,
    deadlineRemindersEnabled: true,
    updatedAt: new Date().toISOString(),
  };
}

export async function getProfile(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  const user = getAuthUser(event);
  if (!user) return errorResponse(401, 'Authentication required.');

  try {
    let profile = await db.getUserProfile(user.userId);
    if (!profile) {
      profile = createDefaultProfile(user.userId, user.email, user.name);
      await db.putUserProfile(profile);
    }
    return successResponse(profile);
  } catch (err) {
    log('ERROR', 'Failed to fetch user profile', {
      userId: user.userId,
      error: err instanceof Error ? err.message : String(err),
    });
    return errorResponse(500, 'Failed to fetch profile.');
  }
}

export async function updateProfile(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  const user = getAuthUser(event);
  if (!user) return errorResponse(401, 'Authentication required.');

  let body: Partial<StudentProfile>;
  try {
    body = event.body ? (JSON.parse(event.body) as Partial<StudentProfile>) : {};
  } catch {
    return errorResponse(400, 'Invalid JSON body.');
  }

  try {
    const existing =
      (await db.getUserProfile(user.userId)) ||
      createDefaultProfile(user.userId, user.email, user.name);

    const yearOfStudy: EligibilityYear = ELIGIBILITY_OPTIONS.includes(
      body.yearOfStudy as EligibilityYear
    )
      ? (body.yearOfStudy as EligibilityYear)
      : existing.yearOfStudy;

    const preferredDomains = Array.isArray(body.preferredDomains)
      ? body.preferredDomains.filter((d) => typeof d === 'string' && d.trim().length > 0)
      : existing.preferredDomains;

    const preferredCategories = Array.isArray(body.preferredCategories)
      ? (body.preferredCategories.filter((c) =>
          OPPORTUNITY_CATEGORIES.includes(c as OpportunityCategory)
        ) as OpportunityCategory[])
      : existing.preferredCategories;

    const updated: StudentProfile = {
      ...existing,
      name: typeof body.name === 'string' && body.name.trim() ? body.name.trim() : existing.name,
      yearOfStudy,
      preferredDomains,
      preferredCategories,
      deadlineRemindersEnabled:
        typeof body.deadlineRemindersEnabled === 'boolean'
          ? body.deadlineRemindersEnabled
          : existing.deadlineRemindersEnabled,
      updatedAt: new Date().toISOString(),
    };

    await db.putUserProfile(updated);
    log('INFO', 'Updated student profile', { userId: user.userId });
    return successResponse(updated);
  } catch (err) {
    log('ERROR', 'Failed to update profile', {
      userId: user.userId,
      error: err instanceof Error ? err.message : String(err),
    });
    return errorResponse(500, 'Failed to update profile.');
  }
}

export async function recordView(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  const user = getAuthUser(event);
  if (!user) return errorResponse(401, 'Authentication required.');

  let opportunityId: string | undefined;
  try {
    const parsed = event.body ? (JSON.parse(event.body) as { opportunityId?: string }) : {};
    opportunityId = parsed.opportunityId;
  } catch {
    return errorResponse(400, 'Invalid JSON body.');
  }

  if (!opportunityId) {
    return errorResponse(400, 'opportunityId is required.');
  }

  try {
    const profile =
      (await db.getUserProfile(user.userId)) ||
      createDefaultProfile(user.userId, user.email, user.name);

    const deduped = [
      opportunityId,
      ...profile.recentlyViewedIds.filter((id) => id !== opportunityId),
    ].slice(0, 12);

    const updated: StudentProfile = {
      ...profile,
      recentlyViewedIds: deduped,
      discoveredCount: Math.max(profile.discoveredCount + 1, deduped.length),
      updatedAt: new Date().toISOString(),
    };

    await db.putUserProfile(updated);
    return successResponse(updated);
  } catch (err) {
    log('ERROR', 'Failed to record view', {
      userId: user.userId,
      opportunityId,
      error: err instanceof Error ? err.message : String(err),
    });
    return errorResponse(500, 'Failed to record viewed opportunity.');
  }
}
