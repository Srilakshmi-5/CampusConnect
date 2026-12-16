import fs from 'fs';
import path from 'path';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import type {
  ContactSubmission,
  Opportunity,
  StudentProfile,
  UserSavedItem,
} from '../../../shared/types';
import { createSeedOpportunities } from './seedData';
import { log } from '../utils/logger';

const OPPORTUNITIES_TABLE =
  process.env.OPPORTUNITIES_TABLE || 'CampusConnectOpportunities';
const USER_SAVED_TABLE =
  process.env.USER_SAVED_TABLE || 'CampusConnectUserSaved';
const USER_PROFILES_TABLE =
  process.env.USER_PROFILES_TABLE || 'CampusConnectUserProfiles';
const CONTACTS_TABLE =
  process.env.CONTACTS_TABLE || 'CampusConnectContacts';

const LOCAL_DB_PATH =
  process.env.LOCAL_DB_PATH || path.resolve(__dirname, '../../.local-db.json');

interface LocalStore {
  opportunities: Opportunity[];
  userSaved: UserSavedItem[];
  profiles: Record<string, StudentProfile>;
  contacts: ContactSubmission[];
}

function isLocalDb(): boolean {
  if (process.env.USE_LOCAL_DB === 'true') return true;
  if (process.env.USE_LOCAL_DB === 'false') return false;
  return !process.env.AWS_LAMBDA_FUNCTION_NAME;
}

let cachedDynamoClient: DynamoDBDocumentClient | null = null;
function getDynamoClient(): DynamoDBDocumentClient {
  if (!cachedDynamoClient) {
    cachedDynamoClient = DynamoDBDocumentClient.from(
      new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' }),
      { marshallOptions: { removeUndefinedValues: true } }
    );
  }
  return cachedDynamoClient;
}

function readLocalStore(): LocalStore {
  if (!fs.existsSync(LOCAL_DB_PATH)) {
    const initial: LocalStore = {
      opportunities: createSeedOpportunities(),
      userSaved: [],
      profiles: {},
      contacts: [],
    };
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    log('INFO', 'Initialized local JSON database with seed opportunities', {
      count: initial.opportunities.length,
      path: LOCAL_DB_PATH,
    });
    return initial;
  }

  const raw = fs.readFileSync(LOCAL_DB_PATH, 'utf8');
  return JSON.parse(raw) as LocalStore;
}

function writeLocalStore(store: LocalStore): void {
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(store, null, 2), 'utf8');
}

export const db = {
  async listOpportunities(): Promise<Opportunity[]> {
    if (isLocalDb()) {
      return readLocalStore().opportunities;
    }

    const result = await getDynamoClient().send(
      new ScanCommand({ TableName: OPPORTUNITIES_TABLE })
    );
    return (result.Items || []) as Opportunity[];
  },

  async getOpportunity(id: string): Promise<Opportunity | null> {
    if (isLocalDb()) {
      const store = readLocalStore();
      return store.opportunities.find((o) => o.id === id) || null;
    }

    const result = await getDynamoClient().send(
      new GetCommand({
        TableName: OPPORTUNITIES_TABLE,
        Key: { id },
      })
    );
    return (result.Item as Opportunity) || null;
  },

  async putOpportunity(opportunity: Opportunity): Promise<Opportunity> {
    if (isLocalDb()) {
      const store = readLocalStore();
      const idx = store.opportunities.findIndex((o) => o.id === opportunity.id);
      if (idx >= 0) {
        store.opportunities[idx] = opportunity;
      } else {
        store.opportunities.unshift(opportunity);
      }
      writeLocalStore(store);
      return opportunity;
    }

    await getDynamoClient().send(
      new PutCommand({
        TableName: OPPORTUNITIES_TABLE,
        Item: opportunity,
      })
    );
    return opportunity;
  },

  async updateOpportunity(
    id: string,
    updates: Partial<Opportunity>
  ): Promise<Opportunity | null> {
    if (isLocalDb()) {
      const store = readLocalStore();
      const idx = store.opportunities.findIndex((o) => o.id === id);
      if (idx < 0) return null;
      const updated: Opportunity = {
        ...store.opportunities[idx],
        ...updates,
        id,
        updatedAt: new Date().toISOString(),
      };
      store.opportunities[idx] = updated;
      writeLocalStore(store);
      return updated;
    }

    const entries = Object.entries(updates).filter(
      ([key, value]) => key !== 'id' && value !== undefined
    );
    if (entries.length === 0) {
      return this.getOpportunity(id);
    }

    const exprNames: Record<string, string> = {};
    const exprValues: Record<string, unknown> = {};
    const setParts: string[] = [];

    entries.forEach(([key, value], index) => {
      const nameAlias = `#f${index}`;
      const valAlias = `:v${index}`;
      exprNames[nameAlias] = key;
      exprValues[valAlias] = value;
      setParts.push(`${nameAlias} = ${valAlias}`);
    });

    exprNames['#updatedAt'] = 'updatedAt';
    exprValues[':updatedAt'] = new Date().toISOString();
    setParts.push('#updatedAt = :updatedAt');

    const result = await getDynamoClient().send(
      new UpdateCommand({
        TableName: OPPORTUNITIES_TABLE,
        Key: { id },
        UpdateExpression: `SET ${setParts.join(', ')}`,
        ExpressionAttributeNames: exprNames,
        ExpressionAttributeValues: exprValues,
        ConditionExpression: 'attribute_exists(id)',
        ReturnValues: 'ALL_NEW',
      })
    );
    return (result.Attributes as Opportunity) || null;
  },

  async deleteOpportunity(id: string): Promise<boolean> {
    if (isLocalDb()) {
      const store = readLocalStore();
      const before = store.opportunities.length;
      store.opportunities = store.opportunities.filter((o) => o.id !== id);
      store.userSaved = store.userSaved.filter((s) => s.opportunityId !== id);
      writeLocalStore(store);
      return store.opportunities.length < before;
    }

    await getDynamoClient().send(
      new DeleteCommand({
        TableName: OPPORTUNITIES_TABLE,
        Key: { id },
      })
    );
    return true;
  },

  async listUserSaved(userId: string): Promise<UserSavedItem[]> {
    if (isLocalDb()) {
      const store = readLocalStore();
      return store.userSaved.filter((item) => item.userId === userId);
    }

    const result = await getDynamoClient().send(
      new QueryCommand({
        TableName: USER_SAVED_TABLE,
        KeyConditionExpression: 'userId = :uid',
        ExpressionAttributeValues: { ':uid': userId },
      })
    );
    return (result.Items || []) as UserSavedItem[];
  },

  async saveOpportunity(userId: string, opportunityId: string): Promise<UserSavedItem> {
    const item: UserSavedItem = {
      userId,
      opportunityId,
      savedAt: new Date().toISOString(),
    };

    if (isLocalDb()) {
      const store = readLocalStore();
      const exists = store.userSaved.find(
        (s) => s.userId === userId && s.opportunityId === opportunityId
      );
      if (exists) return exists;
      store.userSaved.unshift(item);
      writeLocalStore(store);
      return item;
    }

    await getDynamoClient().send(
      new PutCommand({
        TableName: USER_SAVED_TABLE,
        Item: item,
      })
    );
    return item;
  },

  async removeUserSaved(userId: string, opportunityId: string): Promise<void> {
    if (isLocalDb()) {
      const store = readLocalStore();
      store.userSaved = store.userSaved.filter(
        (s) => !(s.userId === userId && s.opportunityId === opportunityId)
      );
      writeLocalStore(store);
      return;
    }

    await getDynamoClient().send(
      new DeleteCommand({
        TableName: USER_SAVED_TABLE,
        Key: { userId, opportunityId },
      })
    );
  },

  async getUserProfile(userId: string): Promise<StudentProfile | null> {
    if (isLocalDb()) {
      const store = readLocalStore();
      return store.profiles[userId] || null;
    }

    const result = await getDynamoClient().send(
      new GetCommand({
        TableName: USER_PROFILES_TABLE,
        Key: { userId },
      })
    );
    return (result.Item as StudentProfile) || null;
  },

  async putUserProfile(profile: StudentProfile): Promise<StudentProfile> {
    if (isLocalDb()) {
      const store = readLocalStore();
      store.profiles[profile.userId] = profile;
      writeLocalStore(store);
      return profile;
    }

    await getDynamoClient().send(
      new PutCommand({
        TableName: USER_PROFILES_TABLE,
        Item: profile,
      })
    );
    return profile;
  },

  async saveContactSubmission(submission: ContactSubmission): Promise<ContactSubmission> {
    if (isLocalDb()) {
      const store = readLocalStore();
      store.contacts.unshift(submission);
      writeLocalStore(store);
      return submission;
    }

    await getDynamoClient().send(
      new PutCommand({
        TableName: CONTACTS_TABLE,
        Item: submission,
      })
    );
    return submission;
  },
};
