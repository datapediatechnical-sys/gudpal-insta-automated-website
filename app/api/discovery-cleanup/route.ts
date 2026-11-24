import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST() {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Discovery cleanup is available only in local development.' }, { status: 403 });
  }
  const apiUrl = process.env.PYTHON_DISCOVERY_API_URL;
  if (!apiUrl) return NextResponse.json({ error: 'Python discovery API URL is missing.' }, { status: 500 });
  try {
    const response = await fetch(`${apiUrl}/discoveries/cleanup`, { method: 'POST', cache: 'no-store' });
    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('Discovery cleanup request failed:', error);
    return NextResponse.json({ error: 'Could not connect to the Python discovery service.' }, { status: 502 });
  }
}
