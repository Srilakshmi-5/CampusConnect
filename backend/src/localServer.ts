import http from 'http';
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';

// Enable local JSON database & local mock auth tokens for seamless local development
process.env.USE_LOCAL_DB = process.env.USE_LOCAL_DB || 'true';
process.env.ALLOW_LOCAL_MOCK_AUTH = process.env.ALLOW_LOCAL_MOCK_AUTH || 'true';

import { submitContact } from './handlers/contact';
import {
  createOpportunity,
  deleteOpportunity,
  getOpportunity,
  listOpportunities,
  toggleFeatureOpportunity,
  updateOpportunity,
} from './handlers/opportunities';
import { getProfile, recordView, updateProfile } from './handlers/profile';
import { listSaved, saveOpportunity, unsaveOpportunity } from './handlers/saved';
import { log } from './utils/logger';
import { CORS_HEADERS, errorResponse, successResponse } from './utils/response';

const PORT = Number(process.env.PORT || 4000);

function readBody(req: http.IncomingMessage): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      if (chunks.length === 0) return resolve(null);
      resolve(Buffer.concat(chunks).toString('utf8'));
    });
    req.on('error', reject);
  });
}

function buildApiGatewayEvent(
  req: http.IncomingMessage,
  url: URL,
  body: string | null,
  pathParameters: Record<string, string> | null
): APIGatewayProxyEvent {
  const queryStringParameters: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    queryStringParameters[key] = value;
  });

  const headers: Record<string, string> = {};
  Object.entries(req.headers).forEach(([key, value]) => {
    if (typeof value === 'string') {
      headers[key] = value;
    } else if (Array.isArray(value)) {
      headers[key] = value.join(',');
    }
  });

  return {
    body,
    headers,
    multiValueHeaders: {},
    httpMethod: req.method || 'GET',
    isBase64Encoded: false,
    path: url.pathname,
    pathParameters,
    queryStringParameters:
      Object.keys(queryStringParameters).length > 0 ? queryStringParameters : null,
    multiValueQueryStringParameters: null,
    stageVariables: null,
    resource: url.pathname,
    requestContext: {
      accountId: 'local-dev',
      apiId: 'local-api',
      authorizer: null,
      protocol: 'HTTP/1.1',
      httpMethod: req.method || 'GET',
      identity: {
        accessKey: null,
        accountId: null,
        apiKey: null,
        apiKeyId: null,
        caller: null,
        clientCert: null,
        cognitoAuthenticationProvider: null,
        cognitoAuthenticationType: null,
        cognitoIdentityId: null,
        cognitoIdentityPoolId: null,
        principalOrgId: null,
        sourceIp: '127.0.0.1',
        user: null,
        userAgent: req.headers['user-agent'] || 'local',
        userArn: null,
      },
      path: url.pathname,
      stage: 'local',
      requestId: `local-${Date.now()}`,
      requestTimeEpoch: Date.now(),
      resourceId: 'local',
      resourcePath: url.pathname,
    },
  };
}

async function routeRequest(
  req: http.IncomingMessage
): Promise<APIGatewayProxyResult> {
  const method = (req.method || 'GET').toUpperCase();
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = url.pathname.replace(/\/+$/, '') || '/';

  if (method === 'OPTIONS') {
    return { statusCode: 204, headers: CORS_HEADERS, body: '' };
  }

  const body = await readBody(req);

  if (method === 'GET' && pathname === '/health') {
    return successResponse({ status: 'ok', mode: 'local-lambda-runtime' });
  }

  // Opportunities routes
  if (method === 'GET' && pathname === '/opportunities') {
    return listOpportunities(buildApiGatewayEvent(req, url, body, null));
  }
  if (method === 'POST' && pathname === '/opportunities') {
    return createOpportunity(buildApiGatewayEvent(req, url, body, null));
  }

  const oppFeatureMatch = pathname.match(/^\/opportunities\/([^/]+)\/feature$/);
  if (method === 'PATCH' && oppFeatureMatch) {
    return toggleFeatureOpportunity(
      buildApiGatewayEvent(req, url, body, { id: oppFeatureMatch[1] })
    );
  }

  const oppIdMatch = pathname.match(/^\/opportunities\/([^/]+)$/);
  if (oppIdMatch) {
    const id = oppIdMatch[1];
    if (method === 'GET') {
      return getOpportunity(buildApiGatewayEvent(req, url, body, { id }));
    }
    if (method === 'PUT') {
      return updateOpportunity(buildApiGatewayEvent(req, url, body, { id }));
    }
    if (method === 'DELETE') {
      return deleteOpportunity(buildApiGatewayEvent(req, url, body, { id }));
    }
  }

  // Saved opportunities routes
  if (method === 'GET' && pathname === '/saved') {
    return listSaved(buildApiGatewayEvent(req, url, body, null));
  }
  if (method === 'POST' && pathname === '/saved') {
    return saveOpportunity(buildApiGatewayEvent(req, url, body, null));
  }
  const savedMatch = pathname.match(/^\/saved\/([^/]+)$/);
  if (method === 'DELETE' && savedMatch) {
    return unsaveOpportunity(
      buildApiGatewayEvent(req, url, body, { opportunityId: savedMatch[1] })
    );
  }

  // Student profile routes
  if (method === 'GET' && pathname === '/profile') {
    return getProfile(buildApiGatewayEvent(req, url, body, null));
  }
  if (method === 'PUT' && pathname === '/profile') {
    return updateProfile(buildApiGatewayEvent(req, url, body, null));
  }
  if (method === 'POST' && pathname === '/profile/views') {
    return recordView(buildApiGatewayEvent(req, url, body, null));
  }

  // Contact form route
  if (method === 'POST' && pathname === '/contact') {
    return submitContact(buildApiGatewayEvent(req, url, body, null));
  }

  return errorResponse(404, `Route not found: ${method} ${pathname}`);
}

const server = http.createServer(async (req, res) => {
  try {
    const result = await routeRequest(req);
    res.writeHead(result.statusCode, result.headers as Record<string, string>);
    res.end(result.body);
  } catch (err) {
    log('ERROR', 'Unhandled local server error', {
      error: err instanceof Error ? err.message : String(err),
    });
    res.writeHead(500, CORS_HEADERS);
    res.end(JSON.stringify({ ok: false, error: 'Internal server error' }));
  }
});

server.listen(PORT, () => {
  log('INFO', `CampusConnect local API server running at http://localhost:${PORT}`, {
    port: PORT,
    dbMode: process.env.USE_LOCAL_DB,
  });
});
