import type { APIGatewayProxyEvent } from 'aws-lambda';
import type { AuthUser, UserRole } from '../../../shared/types';

interface CognitoClaims {
  sub?: string;
  email?: string;
  name?: string;
  'cognito:username'?: string;
  'cognito:groups'?: string[] | string;
  'custom:yearOfStudy'?: string;
}

function parseGroups(rawGroups: string[] | string | undefined): string[] {
  if (!rawGroups) return [];
  if (Array.isArray(rawGroups)) return rawGroups;
  if (typeof rawGroups === 'string') {
    return rawGroups
      .replace(/^\[|\]$/g, '')
      .split(',')
      .map((g) => g.trim())
      .filter(Boolean);
  }
  return [];
}

function decodeJwtPayload(token: string): CognitoClaims | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = Buffer.from(parts[1], 'base64url').toString('utf8');
    return JSON.parse(payload) as CognitoClaims;
  } catch {
    return null;
  }
}

/**
 * Extracts the authenticated user from API Gateway Cognito authorizer claims
 * or, in local dev mode, from a local mock bearer token (`mock.<base64url>`).
 */
export function getAuthUser(event: APIGatewayProxyEvent): AuthUser | null {
  const authorizer = event.requestContext?.authorizer as
    | { claims?: CognitoClaims; jwt?: { claims?: CognitoClaims } }
    | undefined;

  let claims: CognitoClaims | undefined =
    authorizer?.claims || authorizer?.jwt?.claims;

  const authHeader =
    event.headers?.Authorization || event.headers?.authorization || '';

  const allowLocalMock =
    process.env.ALLOW_LOCAL_MOCK_AUTH === 'true' ||
    (!process.env.AWS_LAMBDA_FUNCTION_NAME &&
      process.env.ALLOW_LOCAL_MOCK_AUTH !== 'false');

  if (!claims && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token.startsWith('mock.') && allowLocalMock) {
      try {
        const decoded = JSON.parse(
          Buffer.from(token.slice(5), 'base64url').toString('utf8')
        ) as {
          userId: string;
          email: string;
          name: string;
          role: UserRole;
          groups?: string[];
        };
        const groups = decoded.groups || (decoded.role === 'admin' ? ['Admins'] : ['Students']);
        return {
          userId: decoded.userId,
          email: decoded.email,
          name: decoded.name,
          role: groups.includes('Admins') ? 'admin' : 'student',
          groups,
        };
      } catch {
        return null;
      }
    }

    // Fallback when running behind local proxy with a Cognito JWT
    if (allowLocalMock) {
      claims = decodeJwtPayload(token) || undefined;
    }
  }

  if (!claims || !claims.sub) {
    return null;
  }

  const groups = parseGroups(claims['cognito:groups']);
  const isAdmin = groups.some((g) => g.toLowerCase() === 'admins');

  return {
    userId: claims.sub,
    email: claims.email || `${claims.sub}@campusconnect.edu`,
    name: claims.name || claims['cognito:username'] || 'Student',
    role: isAdmin ? 'admin' : 'student',
    groups,
  };
}

export function isAdminUser(user: AuthUser | null): boolean {
  return Boolean(user && (user.role === 'admin' || user.groups.includes('Admins')));
}
