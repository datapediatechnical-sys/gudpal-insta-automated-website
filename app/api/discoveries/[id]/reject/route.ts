
import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';

type RouteContext = {
  params: { id: string };
};

export async function POST(_request: Request, { params }: RouteContext) {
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
    const sql = neon(databaseUrl);

    const result = await sql`
      UPDATE event_discoveries
      SET
        review_status = 'Rejected',
        reviewed_by = 'local-admin',
        reviewed_at = NOW(),
        updated_at = NOW()
      WHERE id = ${id}
        AND review_status = 'Pending review'
      RETURNING id, review_status
    `;

    if (result.length === 0) {
      return NextResponse.json(
        { error: 'Discovery not found or already reviewed' },
        { status: 409 }
      );
    }

    return NextResponse.json({
      message: 'Discovery rejected successfully',
      discovery: result[0],
    });
  } catch (error) {
    console.error('Discovery reject error:', error);

    return NextResponse.json(
      { error: 'Failed to reject discovery' },
      { status: 500 }
    );
  }
}
