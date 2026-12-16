import { db } from './db/client';
import { createSeedOpportunities } from './db/seedData';
import { log } from './utils/logger';

async function seed(): Promise<void> {
  const opportunities = createSeedOpportunities();
  log('INFO', 'Starting seed process', {
    count: opportunities.length,
    mode: process.env.USE_LOCAL_DB === 'true' ? 'local-json' : 'aws-dynamodb',
  });

  for (const opp of opportunities) {
    await db.putOpportunity(opp);
  }

  log('INFO', 'Seed completed successfully', { seeded: opportunities.length });
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
