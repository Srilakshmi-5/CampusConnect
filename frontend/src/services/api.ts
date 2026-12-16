import type {
  Opportunity,
  OpportunityCreateInput,
  OpportunityFilters,
  OpportunityUpdateInput,
  StudentProfile,
  UserSavedItem,
} from '@shared/types';
import { env } from '../config/env';

interface ApiEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: string;
  details?: string[];
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const base = env.API_BASE_URL.replace(/\/+$/, '');
  const response = await fetch(`${base}${path}`, {
    ...options,
    headers,
  });

  const payload = (await response.json().catch(() => ({
    ok: false,
    error: `HTTP ${response.status}`,
  }))) as ApiEnvelope<T>;

  if (!response.ok || !payload.ok) {
    const detailText =
      Array.isArray(payload.details) && payload.details.length > 0
        ? ` (${payload.details.join(' ')})`
        : '';
    throw new Error((payload.error || 'Request failed') + detailText);
  }

  return payload.data as T;
}

export const api = {
  listOpportunities(filters?: OpportunityFilters): Promise<Opportunity[]> {
    const params = new URLSearchParams();
    if (filters?.search) params.set('search', filters.search);
    if (filters?.category && filters.category !== 'All') {
      params.set('category', filters.category);
    }
    if (filters?.domain && filters.domain !== 'All') {
      params.set('domain', filters.domain);
    }
    if (filters?.type && filters.type !== 'All') params.set('type', filters.type);
    if (filters?.mode && filters.mode !== 'All') params.set('mode', filters.mode);
    if (filters?.eligibility && filters.eligibility !== 'All') {
      params.set('eligibility', filters.eligibility);
    }
    if (filters?.deadlineFilter && filters.deadlineFilter !== 'All') {
      params.set('deadlineFilter', filters.deadlineFilter);
    }
    if (filters?.featuredOnly) params.set('featuredOnly', 'true');

    const qs = params.toString();
    return request<Opportunity[]>(`/opportunities${qs ? `?${qs}` : ''}`);
  },

  getOpportunity(id: string): Promise<Opportunity> {
    return request<Opportunity>(`/opportunities/${encodeURIComponent(id)}`);
  },

  createOpportunity(
    input: OpportunityCreateInput,
    token: string
  ): Promise<Opportunity> {
    return request<Opportunity>(
      '/opportunities',
      { method: 'POST', body: JSON.stringify(input) },
      token
    );
  },

  updateOpportunity(
    id: string,
    input: OpportunityUpdateInput,
    token: string
  ): Promise<Opportunity> {
    return request<Opportunity>(
      `/opportunities/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(input) },
      token
    );
  },

  toggleFeatureOpportunity(
    id: string,
    isFeatured: boolean,
    token: string
  ): Promise<Opportunity> {
    return request<Opportunity>(
      `/opportunities/${encodeURIComponent(id)}/feature`,
      { method: 'PATCH', body: JSON.stringify({ isFeatured }) },
      token
    );
  },

  deleteOpportunity(id: string, token: string): Promise<{ id: string }> {
    return request<{ id: string }>(
      `/opportunities/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    );
  },

  listSaved(token: string): Promise<UserSavedItem[]> {
    return request<UserSavedItem[]>('/saved', { method: 'GET' }, token);
  },

  saveOpportunity(opportunityId: string, token: string): Promise<UserSavedItem> {
    return request<UserSavedItem>(
      '/saved',
      { method: 'POST', body: JSON.stringify({ opportunityId }) },
      token
    );
  },

  unsaveOpportunity(opportunityId: string, token: string): Promise<void> {
    return request<void>(
      `/saved/${encodeURIComponent(opportunityId)}`,
      { method: 'DELETE' },
      token
    );
  },

  getProfile(token: string): Promise<StudentProfile> {
    return request<StudentProfile>('/profile', { method: 'GET' }, token);
  },

  updateProfile(
    updates: Partial<StudentProfile>,
    token: string
  ): Promise<StudentProfile> {
    return request<StudentProfile>(
      '/profile',
      { method: 'PUT', body: JSON.stringify(updates) },
      token
    );
  },

  recordView(opportunityId: string, token: string): Promise<StudentProfile> {
    return request<StudentProfile>(
      '/profile/views',
      { method: 'POST', body: JSON.stringify({ opportunityId }) },
      token
    );
  },

  submitContact(payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }): Promise<{ id: string; received: boolean }> {
    return request<{ id: string; received: boolean }>('/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
