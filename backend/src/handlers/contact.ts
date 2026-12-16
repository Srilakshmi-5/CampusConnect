import { randomUUID } from 'crypto';
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import type { ContactSubmission } from '../../../shared/types';
import { db } from '../db/client';
import { log } from '../utils/logger';
import { errorResponse, successResponse } from '../utils/response';

export async function submitContact(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  let body: Partial<ContactSubmission>;
  try {
    body = event.body ? (JSON.parse(event.body) as Partial<ContactSubmission>) : {};
  } catch {
    return errorResponse(400, 'Invalid JSON body.');
  }

  const name = body.name?.trim() || '';
  const email = body.email?.trim() || '';
  const subject = body.subject?.trim() || '';
  const message = body.message?.trim() || '';

  if (name.length < 2 || !email.includes('@') || subject.length < 3 || message.length < 10) {
    return errorResponse(
      400,
      'Please provide a valid name, email, subject, and message (at least 10 characters).'
    );
  }

  const submission: ContactSubmission = {
    id: `msg-${randomUUID().slice(0, 8)}`,
    name,
    email,
    subject,
    message,
    createdAt: new Date().toISOString(),
  };

  try {
    await db.saveContactSubmission(submission);
    log('INFO', 'Received contact feedback submission', {
      submissionId: submission.id,
      subject,
    });
    return successResponse({ id: submission.id, received: true }, 201);
  } catch (err) {
    log('ERROR', 'Failed to store contact submission', {
      error: err instanceof Error ? err.message : String(err),
    });
    return errorResponse(500, 'Failed to send message.');
  }
}
