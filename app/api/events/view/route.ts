import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { getCurrentUser } from '@/lib/auth/guards';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is not configured');
}

const sql = neon(databaseUrl);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const eventId = String(body.eventId ?? '');

    if (!eventId.startsWith('admin-')) {
      return NextResponse.json(
        { error: 'Invalid event ID.' },
        { status: 400 }
      );
    }

    const databaseEventId = Number(eventId.replace('admin-', ''));

    if (!Number.isInteger(databaseEventId)) {
      return NextResponse.json(
        { error: 'Invalid event ID.' },
        { status: 400 }
      );
    }

    const user = await getCurrentUser();

    await sql`
      INSERT INTO event_views (event_id, user_id)
      SELECT ${databaseEventId}, ${user ? Number(user.userId) : null}
      WHERE EXISTS (
        SELECT 1
        FROM events
        WHERE id = ${databaseEventId}
          AND status = 'Published'
      )
    `;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Event view tracking error:', error);

    return NextResponse.json(
      { error: 'Unable to record event view.' },
      { status: 500 }
    );
  }
}