
import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';

export async function GET() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    return NextResponse.json(
      { error: 'DATABASE_URL is missing' },
      { status: 500 }
    );
  }

  try {
    const sql = neon(databaseUrl);

    const events = await sql`
      SELECT
        id,
        title,
        city,
        event_date,
        category,
        price,
        description,
        image_url
      FROM events
      WHERE status = 'Published'
      ORDER BY event_date ASC NULLS LAST, created_at DESC
    `;

    return NextResponse.json({ events });
  } catch (error) {
    console.error('Failed to fetch published events:', error);

    return NextResponse.json(
      { error: 'Failed to fetch published events' },
      { status: 500 }
    );
  }
}
