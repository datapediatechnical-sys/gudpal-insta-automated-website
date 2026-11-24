
import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';

const ALLOWED_CATEGORIES = [
  'Meetups & Socials',
  'Events & Shows',
  'Tours & Escapes',
  'Fun Activities',
  'Health & Wellness',
  'Stores',
];

type RouteContext = {
  params: { id: string };
};

export async function POST(request: Request, { params }: RouteContext) {
  const { id } = params;
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    return NextResponse.json(
      { error: 'DATABASE_URL is missing' },
      { status: 500 }
    );
  }

  if (!/^\d+$/.test(id)) {
    return NextResponse.json(
      { error: 'Invalid discovery ID' },
      { status: 400 }
    );
  }

  try {
    let body: { category?: unknown };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body' },
        { status: 400 }
      );
    }

    const category = body.category;

    if (
      typeof category !== 'string' ||
      !ALLOWED_CATEGORIES.includes(category)
    ) {
      return NextResponse.json(
        { error: 'Please select a valid Gudpals category' },
        { status: 400 }
      );
    }

    const sql = neon(databaseUrl);

    const result = await sql`
      WITH source AS MATERIALIZED (
        SELECT *
        FROM event_discoveries
        WHERE id = ${id}
          AND review_status = 'Pending review'
        FOR UPDATE
      ),
      inserted AS (
        INSERT INTO events (
          title,
          image_url,
          city,
          event_date,
          category,
          status,
          price,
          description,
          source_url,
          venue,
          address,
          start_time,
          end_time,
          age_minimum,
          age_maximum,
          relevance_category,
          relevance_reason,
          recommended_category,
          category_reason,
          source_name,
          ticket_url,
          organizer_source_url,
          original_platform,
          organizer,
          price_type,
          discovered_categories,
          discovered_at
        )
        SELECT
          title,
          image_url,
          city,
          event_date,
          ${category},
          'Published',
          COALESCE(price, 'Price not listed'),
          description,
          source_url,
          venue,
          address,
          start_time,
          end_time,
          age_minimum,
          age_maximum,
          relevance_category,
          relevance_reason,
          recommended_category,
          category_reason,
          source_name,
          ticket_url,
          organizer_source_url,
          original_platform,
          organizer,
          price_type,
          discovered_categories,
          discovered_at
        FROM source
        RETURNING id
      ),
      updated AS (
        UPDATE event_discoveries AS d
        SET
          review_status = 'Published',
          admin_category = ${category},
          published_event_id = inserted.id,
          reviewed_by = 'local-admin',
          reviewed_at = NOW(),
          updated_at = NOW()
        FROM source
        CROSS JOIN inserted
        WHERE d.id = source.id
        RETURNING d.id, d.published_event_id, d.review_status
      )
      SELECT * FROM updated
    `;

    if (result.length === 0) {
      return NextResponse.json(
        { error: 'Discovery not found or already reviewed' },
        { status: 409 }
      );
    }

    return NextResponse.json({
      message: 'Event published successfully',
      discovery: result[0],
    });
  } catch (error) {
    console.error('Discovery publish error:', error);

    return NextResponse.json(
      { error: 'Failed to publish event' },
      { status: 500 }
    );
  }
}
