
// import { NextResponse } from 'next/server';

// export const dynamic = 'force-dynamic';

// type RouteContext = {
//   params: { jobId: string };
// };

// export async function GET(
//   _request: Request,
//   { params }: RouteContext
// ) {
//   if (process.env.NODE_ENV !== 'development') {
//     return NextResponse.json(
//       { error: 'Discovery jobs are available only in local development.' },
//       { status: 403 }
//     );
//   }

//   const { jobId } = params;
//   const apiUrl = process.env.PYTHON_DISCOVERY_API_URL;

//   if (!apiUrl) {
//     return NextResponse.json(
//       { error: 'Python discovery API URL is missing.' },
//       { status: 500 }
//     );
//   }

//   if (!/^[0-9a-f-]{36}$/i.test(jobId)) {
//     return NextResponse.json(
//       { error: 'Invalid discovery job ID.' },
//       { status: 400 }
//     );
//   }

//   try {
//     const response = await fetch(
//       `${apiUrl}/discoveries/status/${jobId}`,
//       { cache: 'no-store' }
//     );

//     const data = await response.json();

//     return NextResponse.json(data, { status: response.status });
//   } catch (error) {
//     console.error('Discovery job status error:', error);

//     return NextResponse.json(
//       { error: 'Could not connect to the Python discovery service.' },
//       { status: 502 }
//     );
//   }
// }

import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

type RouteContext = {
  params: { jobId: string };
};

export async function GET(
  _request: Request,
  { params }: RouteContext
) {
  const { jobId } = params;
  const apiUrl =
    process.env.BACKEND_INTERNAL_URL ??
    process.env.PYTHON_DISCOVERY_API_URL;

  if (!apiUrl) {
    return NextResponse.json(
      { error: 'Python discovery API URL is configured.' },
      { status: 500 }
    );
  }

  if (!/^\d+$/.test(jobId)) {
    return NextResponse.json(
      { error: 'Invalid discovery job ID.' },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(
      `${apiUrl}/discoveries/status/${jobId}`,
      { cache: 'no-store' }
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error('Discovery job status error:', error);

    return NextResponse.json(
      { error: 'Could not connect to the Python discovery service.' },
      { status: 502 }
    );
  }
}