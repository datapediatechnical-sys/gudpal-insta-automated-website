import { neon } from '@neondatabase/serverless';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is not configured');
}

const sql = neon(databaseUrl);

export async function recordLogin(userId: string): Promise<void> {
  await sql`
    INSERT INTO login_events (user_id)
    VALUES (${userId})
  `;
}