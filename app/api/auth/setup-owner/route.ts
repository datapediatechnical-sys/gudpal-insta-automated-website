import { NextRequest, NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { hashPassword } from '@/lib/auth/password';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is not configured');
}

const sql = neon(databaseUrl);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const setupKey = String(body.setupKey ?? '');
    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const pin = String(body.pin ?? '');

    const configuredSetupKey = process.env.AUTH_SETUP_KEY;

    if (!configuredSetupKey || setupKey !== configuredSetupKey) {
      return NextResponse.json(
        { error: 'Unauthorized setup request.' },
        { status: 401 }
      );
    }

    if (!name || !email || !password || !pin) {
      return NextResponse.json(
        { error: 'Name, email, password and PIN are required.' },
        { status: 400 }
      );
    }

    if (!/^\d{4}$|^\d{6}$/.test(pin)) {
      return NextResponse.json(
        { error: 'PIN must be 4 or 6 digits.' },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters.' },
        { status: 400 }
      );
    }

    const existingOwner = await sql`
      SELECT id
      FROM users
      WHERE role = 'OWNER'
      LIMIT 1
    `;

    if (existingOwner.length > 0) {
      return NextResponse.json(
        { error: 'An owner account already exists.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const pinHash = await hashPassword(pin);

    await sql`
      INSERT INTO users (
        name,
        email,
        password_hash,
        role,
        pin_hash
      )
      VALUES (
        ${name},
        ${email},
        ${passwordHash},
        'OWNER',
        ${pinHash}
      )
    `;

    return NextResponse.json({
      success: true,
      message: 'Owner account created successfully.',
    });
  } catch (error) {
    console.error('Owner setup error:', error);

    return NextResponse.json(
      { error: 'Unable to create owner account.' },
      { status: 500 }
    );
  }
}