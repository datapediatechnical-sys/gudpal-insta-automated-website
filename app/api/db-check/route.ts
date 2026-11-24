
import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';

export async function GET() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    return NextResponse.json(
      { ok: false, error: 'DATABASE_URL is missing' },
      { status: 500 }
    );
  }

  try {
    const sql = neon(databaseUrl);
    const result = await sql`SELECT NOW() AS database_time`;

    return NextResponse.json({
      ok: true,
      message: 'Neon database connected successfully',
      databaseTime: result[0].database_time,
    });
  } catch (error) {
    console.error('Neon connection failed:', error);

    return NextResponse.json(
      { ok: false, error: 'Database connection failed' },
      { status: 500 }
    );
  }
}
