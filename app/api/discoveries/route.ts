import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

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

    const discoveries = await sql`
      SELECT
        id,
        title,
        image_url,
        description,
        city,
        event_date,
        start_time,
        end_time,
        venue,
        address,
        price,
        price_type,
        age_minimum,
        age_maximum,
        organizer,
        source_name,
        source_url,
        ticket_url,
        organizer_source_url,
        original_platform,
        discovered_categories,
        relevance_category,
        relevance_reason,
        recommended_category,
        category_reason,
        review_status,
        admin_category,
        discovered_at
      FROM public.event_discoveries
      ORDER BY
        CASE relevance_category
          WHEN 'senior_relevant' THEN 1
          WHEN 'likely_relevant' THEN 2
          WHEN 'uncertain' THEN 3
          WHEN 'other' THEN 4
          ELSE 4
        END,
        event_date ASC NULLS LAST,
        discovered_at DESC
    `;

    return NextResponse.json({ discoveries });
  } catch (error) {
    console.error('Discovery fetch error:', error);

    return NextResponse.json(
      {
        error: 'Failed to fetch discoveries',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}