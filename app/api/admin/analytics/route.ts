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
    await requireOwner();

    const [
      registeredUsers,
      successfulLogins,
      eventViews,
      pendingEvents,
      publishedEvents,
      registrationsByDay,
      publishedBySection,
    ] = await Promise.all([
      sql`
        SELECT COUNT(*)::int AS count
        FROM users
        WHERE is_active = TRUE
      `,

      sql`
        SELECT COUNT(*)::int AS count
        FROM login_events
      `,

      sql`
        SELECT COUNT(*)::int AS count
        FROM event_views
      `,

      sql`
        SELECT COUNT(*)::int AS count
        FROM events
        WHERE status = 'Pending review'
      `,

      sql`
        SELECT COUNT(*)::int AS count
        FROM events
        WHERE status = 'Published'
      `,

      sql`
        SELECT
            TO_CHAR(day_date, 'Dy') AS day,
            day_date AS date,
            COUNT(u.id)::int AS count
        FROM generate_series(
            (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')::date - INTERVAL '6 days',
            (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')::date,
            INTERVAL '1 day'
        ) AS day_date
        LEFT JOIN users u
            ON (u.created_at AT TIME ZONE 'Asia/Kolkata')::date = day_date::date
        GROUP BY day_date
        ORDER BY day_date
        `,

      sql`
        SELECT
          category,
          COUNT(*)::int AS count
        FROM events
        WHERE status = 'Published'
        GROUP BY category
        ORDER BY category
      `,
    ]);

    return NextResponse.json({
      registeredUsers: Number(registeredUsers[0]?.count ?? 0),
      successfulLogins: Number(successfulLogins[0]?.count ?? 0),
      eventViews: Number(eventViews[0]?.count ?? 0),
      pendingEvents: Number(pendingEvents[0]?.count ?? 0),
      publishedEvents: Number(publishedEvents[0]?.count ?? 0),
      registrationsByDay: registrationsByDay.map((row) => ({
        day: row.day,
        date: row.date,
        count: Number(row.count ?? 0),
      })),
      publishedBySection: publishedBySection.map((row) => ({
        category: row.category,
        count: Number(row.count ?? 0),
      })),
    });
  } catch (error) {
    console.error('Admin analytics error:', error);

    return NextResponse.json(
      { error: 'Unable to load admin analytics.' },
      { status: 500 }
    );
  }
}