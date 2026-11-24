import { neon } from '@neondatabase/serverless';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is not configured');
}

const sql = neon(databaseUrl);

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: 'USER' | 'OWNER';
  pin_hash: string | null;
  is_active: boolean;
}

export async function findUserByEmail(
  email: string
): Promise<UserRecord | null> {
  const normalizedEmail = email.trim().toLowerCase();

  const rows = await sql`
    SELECT
      id,
      name,
      email,
      password_hash,
      role,
      pin_hash,
      is_active
    FROM users
    WHERE email = ${normalizedEmail}
    LIMIT 1
  `;

  return (rows[0] as UserRecord | undefined) ?? null;
}

export async function findUserById(
  userId: string
): Promise<UserRecord | null> {
  const rows = await sql`
    SELECT
      id,
      name,
      email,
      password_hash,
      role,
      pin_hash,
      is_active
    FROM users
    WHERE id = ${userId}
    LIMIT 1
  `;

  return (rows[0] as UserRecord | undefined) ?? null;
}

export async function updateLastLogin(userId: string): Promise<void> {
  await sql`
    UPDATE users
    SET last_login_at = NOW(),
        updated_at = NOW()
    WHERE id = ${userId}
  `;
}