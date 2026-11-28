// import { neon } from '@neondatabase/serverless';
// import { NextResponse } from 'next/server';

// export const dynamic = 'force-dynamic';

// export async function GET() {
//   if (process.env.NODE_ENV !== 'development') {
//     return NextResponse.json(
//       { error: 'Source management is available only in local development.' },
//       { status: 403 }
//     );
//   }

//   const databaseUrl = process.env.DATABASE_URL;

//   if (!databaseUrl) {
//     return NextResponse.json(
//       { error: 'DATABASE_URL is missing.' },
//       { status: 500 }
//     );
//   }

//   try {
//     const sql = neon(databaseUrl);

//     const sources = await sql`
//       SELECT
//         id,
//         name,
//         source_type,
//         base_url,
//         listing_urls,
//         enabled,
//         priority
//       FROM discovery_sources
//       ORDER BY source_type, priority, name
//     `;

//     return NextResponse.json({ sources });
//   } catch (error) {
//     console.error('Discovery source fetch error:', error);

//     return NextResponse.json(
//       {
//         error:
//           'Could not load discovery sources. Run the database migration first.',
//       },
//       { status: 500 }
//     );
//   }
// }

// export async function POST(request: Request) {
//   if (process.env.NODE_ENV !== 'development') {
//     return NextResponse.json(
//       { error: 'Source management is available only in local development.' },
//       { status: 403 }
//     );
//   }

//   const databaseUrl = process.env.DATABASE_URL;

//   if (!databaseUrl) {
//     return NextResponse.json(
//       { error: 'DATABASE_URL is missing.' },
//       { status: 500 }
//     );
//   }

//   try {
//     const body = await request.json();

//     const name = String(body.name ?? '').trim();
//     const baseUrl = String(body.base_url ?? '').trim();
//     const sourceType = body.source_type;

//     const listingUrls = Array.isArray(body.listing_urls)
//       ? body.listing_urls
//       : [baseUrl];

//     if (
//       !name ||
//       name.length > 160 ||
//       !/^https:\/\//i.test(baseUrl) ||
//       !['official_organizer', 'third_party'].includes(sourceType)
//     ) {
//       return NextResponse.json(
//         {
//           error:
//             'Provide a name, HTTPS base URL and valid source type.',
//         },
//         { status: 400 }
//       );
//     }

//     if (
//       listingUrls.some(
//         (url: unknown) =>
//           typeof url !== 'string' || !/^https:\/\//i.test(url)
//       )
//     ) {
//       return NextResponse.json(
//         { error: 'Every listing URL must use HTTPS.' },
//         { status: 400 }
//       );
//     }

//     const sql = neon(databaseUrl);

//     const result = await sql`
//       INSERT INTO discovery_sources (
//         name,
//         source_type,
//         base_url,
//         listing_urls,
//         enabled,
//         priority
//       )
//       VALUES (
//         ${name},
//         ${sourceType},
//         ${baseUrl},
//         ${JSON.stringify(listingUrls)}::jsonb,
//         TRUE,
//         5
//       )
//       ON CONFLICT (base_url)
//       DO UPDATE SET
//         name = EXCLUDED.name,
//         source_type = EXCLUDED.source_type,
//         listing_urls = EXCLUDED.listing_urls,
//         enabled = TRUE,
//         updated_at = NOW()
//       RETURNING
//         id,
//         name,
//         source_type,
//         base_url,
//         listing_urls,
//         enabled,
//         priority
//     `;

//     return NextResponse.json(
//       { source: result[0] },
//       { status: 201 }
//     );
//   } catch (error) {
//     console.error('Discovery source save error:', error);

//     return NextResponse.json(
//       { error: 'Could not save source.' },
//       { status: 500 }
//     );
//   }
// }

// export async function DELETE(request: Request) {
//   if (process.env.NODE_ENV !== 'development') {
//     return NextResponse.json(
//       { error: 'Source management is available only in local development.' },
//       { status: 403 }
//     );
//   }

//   const databaseUrl = process.env.DATABASE_URL;

//   if (!databaseUrl) {
//     return NextResponse.json(
//       { error: 'DATABASE_URL is missing.' },
//       { status: 500 }
//     );
//   }

//   try {
//     const body = await request.json();
//     const id = Number(body.id);

//     if (!Number.isInteger(id) || id <= 0) {
//       return NextResponse.json(
//         { error: 'A valid source ID is required.' },
//         { status: 400 }
//       );
//     }

//     const sql = neon(databaseUrl);

//     const result = await sql`
//       DELETE FROM discovery_sources
//       WHERE id = ${id}
//       RETURNING id, name, source_type, base_url
//     `;

//     if (result.length === 0) {
//       return NextResponse.json(
//         { error: 'Discovery source not found.' },
//         { status: 404 }
//       );
//     }

//     return NextResponse.json({
//       message: 'Discovery source deleted successfully.',
//       source: result[0],
//     });
//   } catch (error) {
//     console.error('Discovery source delete error:', error);

//     return NextResponse.json(
//       { error: 'Could not delete source.' },
//       { status: 500 }
//     );
//   }
// }

import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { requireOwner } from '@/lib/auth/guards';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireOwner();

    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
      return NextResponse.json(
        { error: 'DATABASE_URL is missing.' },
        { status: 500 }
      );
    }

    const sql = neon(databaseUrl);

    const sources = await sql`
      SELECT
        id,
        name,
        source_type,
        base_url,
        listing_urls,
        enabled,
        priority
      FROM discovery_sources
      ORDER BY source_type, priority, name
    `;

    return NextResponse.json({ sources });
  } catch (error) {
    console.error('Discovery source fetch error:', error);

    return NextResponse.json(
      {
        error:
          'Could not load discovery sources. Run the database migration first.',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await requireOwner();

    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
      return NextResponse.json(
        { error: 'DATABASE_URL is missing.' },
        { status: 500 }
      );
    }

    const body = await request.json();

    const name = String(body.name ?? '').trim();
    const baseUrl = String(body.base_url ?? '').trim();
    const sourceType = body.source_type;

    const listingUrls = Array.isArray(body.listing_urls)
      ? body.listing_urls
      : [baseUrl];

    if (
      !name ||
      name.length > 160 ||
      !/^https:\/\//i.test(baseUrl) ||
      !['official_organizer', 'third_party'].includes(sourceType)
    ) {
      return NextResponse.json(
        {
          error:
            'Provide a name, HTTPS base URL and valid source type.',
        },
        { status: 400 }
      );
    }

    if (
      listingUrls.some(
        (url: unknown) =>
          typeof url !== 'string' || !/^https:\/\//i.test(url)
      )
    ) {
      return NextResponse.json(
        { error: 'Every listing URL must use HTTPS.' },
        { status: 400 }
      );
    }

    const sql = neon(databaseUrl);

    const result = await sql`
      INSERT INTO discovery_sources (
        name,
        source_type,
        base_url,
        listing_urls,
        enabled,
        priority
      )
      VALUES (
        ${name},
        ${sourceType},
        ${baseUrl},
        ${JSON.stringify(listingUrls)}::jsonb,
        TRUE,
        5
      )
      ON CONFLICT (base_url)
      DO UPDATE SET
        name = EXCLUDED.name,
        source_type = EXCLUDED.source_type,
        listing_urls = EXCLUDED.listing_urls,
        enabled = TRUE,
        updated_at = NOW()
      RETURNING
        id,
        name,
        source_type,
        base_url,
        listing_urls,
        enabled,
        priority
    `;

    return NextResponse.json(
      { source: result[0] },
      { status: 201 }
    );
  } catch (error) {
    console.error('Discovery source save error:', error);

    return NextResponse.json(
      { error: 'Could not save source.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    await requireOwner();

    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
      return NextResponse.json(
        { error: 'DATABASE_URL is missing.' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const id = Number(body.id);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: 'A valid source ID is required.' },
        { status: 400 }
      );
    }

    const sql = neon(databaseUrl);

    const result = await sql`
      DELETE FROM discovery_sources
      WHERE id = ${id}
      RETURNING id, name, source_type, base_url
    `;

    if (result.length === 0) {
      return NextResponse.json(
        { error: 'Discovery source not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: 'Discovery source deleted successfully.',
      source: result[0],
    });
  } catch (error) {
    console.error('Discovery source delete error:', error);

    return NextResponse.json(
      { error: 'Could not delete source.' },
      { status: 500 }
    );
  }
}