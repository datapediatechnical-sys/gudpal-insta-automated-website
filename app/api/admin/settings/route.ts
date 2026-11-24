import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { requireOwner } from '@/lib/auth/guards';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is not configured');
}

const sql = neon(databaseUrl);

export async function GET() {
  try {
    const currentUser = await requireOwner();

    const rows = await sql`
      SELECT
        id,
        name,
        email
      FROM users
      WHERE id = ${Number(currentUser.userId)}
        AND role = 'OWNER'
        AND is_active = TRUE
      LIMIT 1
    `;

    if (!rows.length) {
      return NextResponse.json(
        { error: 'Owner account not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      owner: {
        id: String(rows[0].id),
        name: String(rows[0].name),
        email: String(rows[0].email),
      },
    });
  } catch (error) {
    console.error('Admin settings GET error:', error);

    return NextResponse.json(
      { error: 'Unable to load owner settings.' },
      { status: 500 }
    );
  }
}