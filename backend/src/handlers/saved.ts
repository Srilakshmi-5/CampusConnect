import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { db } from '../db/client';
import { getAuthUser } from '../utils/auth';
import { log } from '../utils/logger';
import { errorResponse, successResponse } from '../utils/response';

export async function listSaved(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  const user = getAuthUser(event);
  if (!user) return errorResponse(401, 'Please sign in to view saved opportunities.');

  try {
    const savedRows = await db.listUserSaved(user.userId);
    const opportunities = await db.listOpportunities();
    const oppMap = new Map(opportunities.map((o) => [o.id, o]));

    const enriched = savedRows
      .map((row) => ({
        ...row,
        opportunity: oppMap.get(row.opportunityId),
      }))
      .filter((row) => Boolean(row.opportunity))
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt));

    return successResponse(enriched);
  } catch (err) {
    log('ERROR', 'Failed to list saved opportunities', {
      userId: user.userId,
      error: err instanceof Error ? err.message : String(err),
    });
    return errorResponse(500, 'Failed to fetch saved opportunities.');
  }
}

export async function saveOpportunity(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  const user = getAuthUser(event);
  if (!user) return errorResponse(401, 'Please sign in to save opportunities.');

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
    const opportunity = await db.getOpportunity(opportunityId);
    if (!opportunity) {
      return errorResponse(404, 'Opportunity not found.');
    }

    const saved = await db.saveOpportunity(user.userId, opportunityId);
    log('INFO', 'Saved opportunity', {
      userId: user.userId,
      opportunityId,
      action: 'saveOpportunity',
    });

    return successResponse({ ...saved, opportunity }, 201);
  } catch (err) {
    log('ERROR', 'Failed to save opportunity', {
      userId: user.userId,
      opportunityId,
      error: err instanceof Error ? err.message : String(err),
    });
    return errorResponse(500, 'Failed to save opportunity.');
  }
}

export async function unsaveOpportunity(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  const user = getAuthUser(event);
  if (!user) return errorResponse(401, 'Authentication required.');

  const opportunityId = event.pathParameters?.opportunityId;
  if (!opportunityId) {
    return errorResponse(400, 'opportunityId path parameter is required.');
  }

  try {
    await db.removeUserSaved(user.userId, opportunityId);
    log('INFO', 'Removed saved opportunity', {
      userId: user.userId,
      opportunityId,
      action: 'unsaveOpportunity',
    });
    return successResponse({ opportunityId, removed: true });
  } catch (err) {
    log('ERROR', 'Failed to remove saved opportunity', {
      userId: user.userId,
      opportunityId,
      error: err instanceof Error ? err.message : String(err),
    });
    return errorResponse(500, 'Failed to remove saved opportunity.');
  }
}
