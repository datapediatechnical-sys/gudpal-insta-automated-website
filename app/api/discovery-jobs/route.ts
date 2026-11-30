
// import { NextResponse } from 'next/server';

// export const dynamic = 'force-dynamic';

// export async function POST(request: Request) {
//   if (process.env.NODE_ENV !== 'development') {
//     return NextResponse.json(
//       { error: 'Discovery jobs are available only in local development.' },
//       { status: 403 }
//     );
//   }

//   const apiUrl = process.env.PYTHON_DISCOVERY_API_URL;

//   if (!apiUrl) {
//     return NextResponse.json(
//       { error: 'Python discovery API URL is missing.' },
//       { status: 500 }
//     );
//   }

//   try {
//     const body = await request.json();
//     const limit = Number(body.limit ?? 10);
//     const target_age = Number(body.target_age ?? 50);
//     const location = body.location ?? 'Delhi NCR';
//     const source_mode = body.source_mode ?? 'all';
//     const official_source = body.official_source ?? 'all';
//     const third_party_source = body.third_party_source ?? 'all';

//     if (![10, 20].includes(limit)) {
//       return NextResponse.json(
//         { error: 'Batch size must be 10 or 20.' },
//         { status: 400 }
//       );
//     }

//     if (!Number.isInteger(target_age) || target_age < 18 || target_age > 100) {
//       return NextResponse.json({ error: 'Target age must be between 18 and 100.' }, { status: 400 });
//     }
//     if (location !== 'Delhi NCR' || !['all', 'internet_only', 'official_only', 'third_party_only'].includes(source_mode) || typeof official_source !== 'string' || typeof third_party_source !== 'string') {
//       return NextResponse.json({ error: 'Invalid discovery settings.' }, { status: 400 });
//     }

//     const response = await fetch(`${apiUrl}/discoveries/run`, {
//       method: 'POST',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify({ limit, target_age, location, source_mode, official_source, third_party_source }),
//       cache: 'no-store',
//     });

//     const data = await response.json();

//     return NextResponse.json(data, { status: response.status });
//   } catch (error) {
//     console.error('Discovery job start error:', error);

//     return NextResponse.json(
//       { error: 'Could not connect to the Python discovery service.' },
//       { status: 502 }
//     );
//   }
// }

import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const apiUrl =
    process.env.BACKEND_INTERNAL_URL ??
    process.env.PYTHON_DISCOVERY_API_URL;

  if (!apiUrl) {
    return NextResponse.json(
      { error: 'Python discovery API URL is missing.' },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();

    const limit = Number(body.limit ?? 10);
    const target_age = Number(body.target_age ?? 50);
    const location = body.location ?? 'Delhi NCR';
    const source_mode = body.source_mode ?? 'all';
    const official_source = body.official_source ?? 'all';
    const third_party_source = body.third_party_source ?? 'all';
    const search_query = body.search_query ?? '';

    if (![10, 20].includes(limit)) {
      return NextResponse.json(
        { error: 'Batch size must be 10 or 20.' },
        { status: 400 }
      );
    }

    if (
      !Number.isInteger(target_age) ||
      target_age < 18 ||
      target_age > 100
    ) {
      return NextResponse.json(
        { error: 'Target age must be between 18 and 100.' },
        { status: 400 }
      );
    }

    if (
      location !== 'Delhi NCR' ||
      ![
        'all',
        'internet_only',
        'official_only',
        'third_party_only',
      ].includes(source_mode) ||
      typeof official_source !== 'string' ||
      typeof third_party_source !== 'string' ||
      typeof search_query !== 'string'
    ) {
      return NextResponse.json(
        { error: 'Invalid discovery settings.' },
        { status: 400 }
      );
    }

    const response = await fetch(`${apiUrl}/discoveries/run`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        limit,
        target_age,
        location,
        source_mode,
        official_source,
        third_party_source,
        search_query,
      }),
      cache: 'no-store',
    });

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error('Discovery job start error:', error);

    return NextResponse.json(
      { error: 'Could not connect to the Python discovery service.' },
      { status: 502 }
    );
  }
}