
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
        status,
        price,
        description,
        source_url,
        image_url,
        created_at,
        updated_at
      FROM events
      ORDER BY created_at DESC
    `;

    return NextResponse.json({ events });
  } catch (error) {
    console.error('Failed to fetch events:', error);

    return NextResponse.json(
      { error: 'Failed to fetch events' },
      { status: 500 }
    );
  }
}


export async function POST(request: Request) {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    return Response.json(
      { error: 'DATABASE_URL is missing' },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();

    const title = String(body.title ?? '').trim();
    const city = String(body.city ?? '').trim();
    const category = String(body.category ?? '').trim();
    const status = String(body.status ?? 'Pending review');
    const price = String(body.price ?? 'Free');

    const allowedCategories = [
      'Meetups & Socials',
      'Events & Shows',
      'Tours & Escapes',
      'Fun Activities',
      'Health & Wellness',
      'Stores',
    ];

    if (!title || !city || !allowedCategories.includes(category)) {
      return Response.json(
        { error: 'Valid title, city, and category are required' },
        { status: 400 }
      );
    }

    if (!['Pending review', 'Published', 'Rejected'].includes(status)) {
      return Response.json(
        { error: 'Invalid event status' },
        { status: 400 }
      );
    }

    const sql = neon(databaseUrl);

    const result = await sql`
      INSERT INTO events (
        title, city, category, status, price,
        event_date, description, source_url, image_url
      )
      VALUES (
        ${title},
        ${city},
        ${category},
        ${status},
        ${price},
        ${body.event_date || null},
        ${body.description || null},
        ${body.source_url || null},
        ${body.image_url || null}
      )
      RETURNING *
    `;

    return Response.json({ event: result[0] }, { status: 201 });
  } catch (error) {
    console.error('Failed to create event:', error);

    return Response.json(
      { error: 'Failed to create event' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    return Response.json(
      { error: 'DATABASE_URL is missing' },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();
    const id = Number(body.id);
    const status = String(body.status ?? '');
    const allowedStatuses = ['Pending review', 'Published', 'Rejected'];

    if (!Number.isSafeInteger(id) || id <= 0 ||
        !allowedStatuses.includes(status)) {
      return Response.json(
        { error: 'Valid event ID and status are required' },
        { status: 400 }
      );
    }

    const sql = neon(databaseUrl);

    const category = body.category;

    if (
    category !== undefined &&
    ![
        'Meetups & Socials',
        'Events & Shows',
        'Tours & Escapes',
        'Fun Activities',
        'Health & Wellness',
        'Stores',
    ].includes(category)
    ) {
    return Response.json(
        { error: 'Invalid category' },
        { status: 400 }
    );
    }

    const result = await sql`
    UPDATE events
    SET
        status = ${status},
        category = COALESCE(${category ?? null}, category),
        updated_at = NOW()
    WHERE id = ${id}
    RETURNING *
    `;

    if (result.length === 0) {
      return Response.json(
        { error: 'Event not found' },
        { status: 404 }
      );
    }

    return Response.json({ event: result[0] });
  } catch (error) {
    console.error('Failed to update event:', error);

    return Response.json(
      { error: 'Failed to update event' },
      { status: 500 }
    );
  }
}
