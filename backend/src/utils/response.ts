import type { APIGatewayProxyResult } from 'aws-lambda';

const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';

export const CORS_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
  'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-Amz-Date,X-Api-Key,X-Amz-Security-Token',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
};

export function jsonResponse<T>(statusCode: number, body: T): APIGatewayProxyResult {
  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify(body),
  };
}

export function successResponse<T>(data: T, statusCode = 200): APIGatewayProxyResult {
  return jsonResponse(statusCode, { ok: true, data });
}

export function errorResponse(
  statusCode: number,
  message: string,
  details?: unknown
): APIGatewayProxyResult {
  return jsonResponse(statusCode, {
    ok: false,
    error: message,
    ...(details !== undefined ? { details } : {}),
  });
}
