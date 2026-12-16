import { randomUUID } from 'crypto';
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import type { EligibilityYear, Opportunity } from '../../../shared/types';
import { db } from '../db/client';
import { getAuthUser, isAdminUser } from '../utils/auth';
import { log } from '../utils/logger';
import { errorResponse, successResponse } from '../utils/response';
import {
  validateCreateOpportunity,
  validateUpdateOpportunity,
} from '../utils/validation';

function parseBody(event: APIGatewayProxyEvent): unknown {
  if (!event.body) return null;
  try {
    return JSON.parse(event.body);
  } catch {
    return null;
  }
}

function isClosingSoon(deadlineIso: string, windowDays = 7): boolean {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const target = new Date(`${deadlineIso}T00:00:00Z`);
  const diffDays = (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= windowDays;
}

function isUpcoming(deadlineIso: string): boolean {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const target = new Date(`${deadlineIso}T00:00:00Z`);
  return target.getTime() >= today.getTime();
}

function filterOpportunities(
  items: Opportunity[],
  query: Record<string, string | undefined>
): Opportunity[] {
  const search = query.search?.trim().toLowerCase();
  const category = query.category;
  const domain = query.domain;
  const type = query.type;
  const mode = query.mode;
  const eligibility = query.eligibility as EligibilityYear | undefined;
  const deadlineFilter = query.deadlineFilter;
  const featuredOnly = query.featuredOnly === 'true';

  return items
    .filter((item) => {
      if (featuredOnly && !item.isFeatured) return false;
      if (category && category !== 'All' && item.category !== category) return false;
      if (
        domain &&
        domain !== 'All' &&
        item.domain.toLowerCase() !== domain.toLowerCase()
      ) {
        return false;
      }
      if (type && type !== 'All' && item.type !== type) return false;
      if (mode && mode !== 'All' && item.mode !== mode) return false;
      if (eligibility && eligibility !== 'All') {
        const matchesYear =
          item.eligibility.includes('All') || item.eligibility.includes(eligibility);
        if (!matchesYear) return false;
      }
      if (deadlineFilter === 'Closing Soon' && !isClosingSoon(item.deadline)) {
        return false;
      }
      if (deadlineFilter === 'Upcoming' && !isUpcoming(item.deadline)) {
        return false;
      }
      if (search) {
        const haystack = [
          item.title,
          item.organization,
          item.domain,
          item.category,
          item.description,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listOpportunities(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  const requestId = event.requestContext?.requestId;
  try {
    const items = await db.listOpportunities();
    const query = event.queryStringParameters || {};
    const filtered = filterOpportunities(items, query);

    log('INFO', 'Listed opportunities', {
      requestId,
      action: 'listOpportunities',
      total: items.length,
      returned: filtered.length,
    });

    return successResponse(filtered);
  } catch (err) {
    log('ERROR', 'Failed to list opportunities', {
      requestId,
      action: 'listOpportunities',
      error: err instanceof Error ? err.message : String(err),
    });
    return errorResponse(500, 'Failed to fetch opportunities.');
  }
}

export async function getOpportunity(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  const id = event.pathParameters?.id;
  if (!id) {
    return errorResponse(400, 'Opportunity ID is required.');
  }

  try {
    const item = await db.getOpportunity(id);
    if (!item) {
      return errorResponse(404, 'Opportunity not found.');
    }
    return successResponse(item);
  } catch (err) {
    log('ERROR', 'Failed to fetch opportunity', {
      requestId: event.requestContext?.requestId,
      id,
      error: err instanceof Error ? err.message : String(err),
    });
    return errorResponse(500, 'Failed to fetch opportunity details.');
  }
}

export async function createOpportunity(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  const user = getAuthUser(event);
  if (!user) return errorResponse(401, 'Authentication required.');
  if (!isAdminUser(user)) return errorResponse(403, 'Admin privileges required.');

  const body = parseBody(event);
  const validation = validateCreateOpportunity(body);
  if (!validation.valid) {
    return errorResponse(400, 'Validation failed.', validation.errors);
  }

  const now = new Date().toISOString();
  const newOpportunity: Opportunity = {
    id: `opp-${randomUUID().slice(0, 8)}`,
    ...validation.data,
    isVerified: validation.data.isVerified ?? true,
    isFeatured: validation.data.isFeatured ?? false,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await db.putOpportunity(newOpportunity);
    log('INFO', 'Created opportunity', {
      userId: user.userId,
      opportunityId: newOpportunity.id,
      action: 'createOpportunity',
    });
    return successResponse(newOpportunity, 201);
  } catch (err) {
    log('ERROR', 'Failed to create opportunity', {
      userId: user.userId,
      error: err instanceof Error ? err.message : String(err),
    });
    return errorResponse(500, 'Failed to create opportunity.');
  }
}

export async function updateOpportunity(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  const user = getAuthUser(event);
  if (!user) return errorResponse(401, 'Authentication required.');
  if (!isAdminUser(user)) return errorResponse(403, 'Admin privileges required.');

  const id = event.pathParameters?.id;
  if (!id) return errorResponse(400, 'Opportunity ID is required.');

  const body = parseBody(event);
  const validation = validateUpdateOpportunity(body);
  if (!validation.valid) {
    return errorResponse(400, 'Validation failed.', validation.errors);
  }

  try {
    const existing = await db.getOpportunity(id);
    if (!existing) return errorResponse(404, 'Opportunity not found.');

    const updated = await db.updateOpportunity(id, validation.data);
    log('INFO', 'Updated opportunity', {
      userId: user.userId,
      opportunityId: id,
      action: 'updateOpportunity',
    });
    return successResponse(updated);
  } catch (err) {
    log('ERROR', 'Failed to update opportunity', {
      userId: user.userId,
      opportunityId: id,
      error: err instanceof Error ? err.message : String(err),
    });
    return errorResponse(500, 'Failed to update opportunity.');
  }
}

export async function toggleFeatureOpportunity(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  const user = getAuthUser(event);
  if (!user) return errorResponse(401, 'Authentication required.');
  if (!isAdminUser(user)) return errorResponse(403, 'Admin privileges required.');

  const id = event.pathParameters?.id;
  if (!id) return errorResponse(400, 'Opportunity ID is required.');

  try {
    const existing = await db.getOpportunity(id);
    if (!existing) return errorResponse(404, 'Opportunity not found.');

    const body = parseBody(event) as { isFeatured?: boolean } | null;
    const nextFeatured =
      body && typeof body.isFeatured === 'boolean'
        ? body.isFeatured
        : !existing.isFeatured;

    const updated = await db.updateOpportunity(id, { isFeatured: nextFeatured });
    log('INFO', 'Toggled featured status', {
      userId: user.userId,
      opportunityId: id,
      isFeatured: nextFeatured,
    });
    return successResponse(updated);
  } catch (err) {
    log('ERROR', 'Failed to toggle feature flag', {
      userId: user.userId,
      opportunityId: id,
      error: err instanceof Error ? err.message : String(err),
    });
    return errorResponse(500, 'Failed to update featured status.');
  }
}

export async function deleteOpportunity(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  const user = getAuthUser(event);
  if (!user) return errorResponse(401, 'Authentication required.');
  if (!isAdminUser(user)) return errorResponse(403, 'Admin privileges required.');

  const id = event.pathParameters?.id;
  if (!id) return errorResponse(400, 'Opportunity ID is required.');

  try {
    const existing = await db.getOpportunity(id);
    if (!existing) return errorResponse(404, 'Opportunity not found.');

    await db.deleteOpportunity(id);
    log('INFO', 'Deleted opportunity', {
      userId: user.userId,
      opportunityId: id,
      action: 'deleteOpportunity',
    });
    return successResponse({ id, deleted: true });
  } catch (err) {
    log('ERROR', 'Failed to delete opportunity', {
      userId: user.userId,
      opportunityId: id,
      error: err instanceof Error ? err.message : String(err),
    });
    return errorResponse(500, 'Failed to delete opportunity.');
  }
}
