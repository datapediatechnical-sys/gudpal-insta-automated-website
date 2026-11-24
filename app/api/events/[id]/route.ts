import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { requireOwner } from '@/lib/auth/guards';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is not configured');
}

const sql = neon(databaseUrl);

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireOwner();

    const eventId = Number(params.id);

    if (!Number.isInteger(eventId)) {
      return NextResponse.json(
        { error: 'Invalid event ID.' },
        { status: 400 }
      );
    }

    await sql`
      DELETE FROM event_views
      WHERE event_id = ${eventId}
    `;

    const deleted = await sql`
      DELETE FROM events
      WHERE id = ${eventId}
        AND status = 'Published'
      RETURNING id, title
    `;

    if (!deleted.length) {
      return NextResponse.json(
        { error: 'Published event not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      event: deleted[0],
    });
  } catch (error) {
    console.error('Delete published event error:', error);

    return NextResponse.json(
      { error: 'Unable to delete the published event.' },
      { status: 500 }
    );
  }
}