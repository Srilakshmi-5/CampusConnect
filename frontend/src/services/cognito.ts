import {
  AuthenticationDetails,
  CognitoUser,
  CognitoUserAttribute,
  CognitoUserPool,
  type CognitoUserSession,
} from 'amazon-cognito-identity-js';
import type { AuthUser, EligibilityYear, UserRole } from '@shared/types';
import { env } from '../config/env';

export interface AuthSessionResult {
  user: AuthUser;
  token: string;
}

const MOCK_STORAGE_KEY = 'campusconnect_mock_session_v1';
const MOCK_USERS_KEY = 'campusconnect_mock_users_v1';

interface MockUserRecord {
  userId: string;
  email: string;
  name: string;
  password: string;
  role: UserRole;
  yearOfStudy: EligibilityYear;
}

const DEFAULT_MOCK_USERS: MockUserRecord[] = [
  {
    userId: 'student-demo-01',
    email: 'student@campusconnect.edu',
    name: 'Alex Rivera',
    password: 'Password123',
    role: 'student',
    yearOfStudy: '3rd Year',
  },
  {
    userId: 'admin-demo-01',
    email: 'admin@campusconnect.edu',
    name: 'CampusConnect Admin',
    password: 'AdminPassword123',
    role: 'admin',
    yearOfStudy: 'All',
  },
];

function getMockUsers(): MockUserRecord[] {
  try {
    const raw = localStorage.getItem(MOCK_USERS_KEY);
    if (!raw) {
      localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(DEFAULT_MOCK_USERS));
      return DEFAULT_MOCK_USERS;
    }
    return JSON.parse(raw) as MockUserRecord[];
  } catch {
    return DEFAULT_MOCK_USERS;
  }
}

function encodeMockToken(user: AuthUser): string {
  const payload = JSON.stringify({
    userId: user.userId,
    email: user.email,
    name: user.name,
    role: user.role,
    groups: user.groups,
  });
  const base64 = btoa(unescape(encodeURIComponent(payload)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `mock.${base64}`;
}

function toAuthUser(record: MockUserRecord): AuthUser {
  return {
    userId: record.userId,
    email: record.email,
    name: record.name,
    role: record.role,
    groups: record.role === 'admin' ? ['Admins'] : ['Students'],
    yearOfStudy: record.yearOfStudy,
  };
}

function getUserPool(): CognitoUserPool {
  if (!env.COGNITO_USER_POOL_ID || !env.COGNITO_CLIENT_ID) {
    throw new Error(
      'Cognito User Pool ID and Client ID must be configured when VITE_USE_MOCK_AUTH=false.'
    );
  }
  return new CognitoUserPool({
    UserPoolId: env.COGNITO_USER_POOL_ID,
    ClientId: env.COGNITO_CLIENT_ID,
  });
}

function parseCognitoSession(session: CognitoUserSession): AuthSessionResult {
  const idToken = session.getIdToken();
  const payload = idToken.decodePayload();
  const rawGroups = payload['cognito:groups'];
  const groups: string[] = Array.isArray(rawGroups) ? rawGroups : [];
  const isAdmin = groups.some((g) => g.toLowerCase() === 'admins');

  return {
    token: idToken.getJwtToken(),
    user: {
      userId: String(payload.sub),
      email: String(payload.email || ''),
      name: String(payload.name || payload['cognito:username'] || 'Student'),
      role: isAdmin ? 'admin' : 'student',
      groups,
      yearOfStudy: (payload['custom:yearOfStudy'] as EligibilityYear) || 'All',
    },
  };
}

export const authService = {
  isMockMode(): boolean {
    return env.USE_MOCK_AUTH;
  },

  async getCurrentSession(): Promise<AuthSessionResult | null> {
    if (env.USE_MOCK_AUTH) {
      const raw = localStorage.getItem(MOCK_STORAGE_KEY);
      if (!raw) return null;
      try {
        return JSON.parse(raw) as AuthSessionResult;
      } catch {
        return null;
      }
    }

    const pool = getUserPool();
    const currentUser = pool.getCurrentUser();
    if (!currentUser) return null;

    return new Promise((resolve) => {
      currentUser.getSession(
        (err: Error | null, session: CognitoUserSession | null) => {
          if (err || !session || !session.isValid()) {
            resolve(null);
            return;
          }
          resolve(parseCognitoSession(session));
        }
      );
    });
  },

  async signIn(email: string, password: string): Promise<AuthSessionResult> {
    if (env.USE_MOCK_AUTH) {
      const users = getMockUsers();
      const found = users.find(
        (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
      );
      if (!found) {
        throw new Error('Invalid email or password.');
      }
      const authUser = toAuthUser(found);
      const session: AuthSessionResult = {
        user: authUser,
        token: encodeMockToken(authUser),
      };
      localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(session));
      return session;
    }

    const pool = getUserPool();
    const cognitoUser = new CognitoUser({ Username: email.trim(), Pool: pool });
    const authDetails = new AuthenticationDetails({
      Username: email.trim(),
      Password: password,
    });

    return new Promise((resolve, reject) => {
      cognitoUser.authenticateUser(authDetails, {
        onSuccess: (session) => resolve(parseCognitoSession(session)),
        onFailure: (err) => reject(new Error(err.message || 'Sign-in failed')),
      });
    });
  },

  async signInDemo(role: UserRole): Promise<AuthSessionResult> {
    const target = DEFAULT_MOCK_USERS.find((u) => u.role === role)!;
    const authUser = toAuthUser(target);
    const session: AuthSessionResult = {
      user: authUser,
      token: encodeMockToken(authUser),
    };
    localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(session));
    return session;
  },

  async signUp(params: {
    name: string;
    email: string;
    password: string;
    yearOfStudy: EligibilityYear;
  }): Promise<{ needsConfirmation: boolean; session?: AuthSessionResult }> {
    if (env.USE_MOCK_AUTH) {
      const users = getMockUsers();
      if (users.some((u) => u.email.toLowerCase() === params.email.trim().toLowerCase())) {
        throw new Error('An account with this email already exists.');
      }
      const newRecord: MockUserRecord = {
        userId: `student-${Date.now()}`,
        email: params.email.trim(),
        name: params.name.trim(),
        password: params.password,
        role: 'student',
        yearOfStudy: params.yearOfStudy,
      };
      localStorage.setItem(MOCK_USERS_KEY, JSON.stringify([...users, newRecord]));
      const authUser = toAuthUser(newRecord);
      const session: AuthSessionResult = {
        user: authUser,
        token: encodeMockToken(authUser),
      };
      localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(session));
      return { needsConfirmation: false, session };
    }

    const pool = getUserPool();
    const attributes = [
      new CognitoUserAttribute({ Name: 'name', Value: params.name.trim() }),
      new CognitoUserAttribute({ Name: 'email', Value: params.email.trim() }),
      new CognitoUserAttribute({
        Name: 'custom:yearOfStudy',
        Value: params.yearOfStudy,
      }),
    ];

    return new Promise((resolve, reject) => {
      pool.signUp(
        params.email.trim(),
        params.password,
        attributes,
        [],
        (err) => {
          if (err) {
            reject(new Error(err.message || 'Sign-up failed'));
            return;
          }
          resolve({ needsConfirmation: true });
        }
      );
    });
  },

  async confirmSignUp(email: string, code: string): Promise<void> {
    if (env.USE_MOCK_AUTH) return;

    const pool = getUserPool();
    const cognitoUser = new CognitoUser({ Username: email.trim(), Pool: pool });
    return new Promise((resolve, reject) => {
      cognitoUser.confirmRegistration(code.trim(), true, (err) => {
        if (err) {
          reject(new Error(err.message || 'Verification failed'));
          return;
        }
        resolve();
      });
    });
  },

  signOut(): void {
    if (env.USE_MOCK_AUTH) {
      localStorage.removeItem(MOCK_STORAGE_KEY);
      return;
    }

    try {
      const pool = getUserPool();
      pool.getCurrentUser()?.signOut();
    } catch {
      // Ignore if Cognito isn't configured
    }
  },
};
