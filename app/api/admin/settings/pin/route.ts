import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { requireOwner } from '@/lib/auth/guards';
import { hashPassword, verifyPassword } from '@/lib/auth/password';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is not configured');
}

const sql = neon(databaseUrl);

export async function PATCH(request: Request) {
  try {
    const currentUser = await requireOwner();

    const body = await request.json();

    const currentPin = String(body.currentPin ?? '');
    const newPin = String(body.newPin ?? '');
    const confirmPin = String(body.confirmPin ?? '');

    if (!currentPin || !newPin || !confirmPin) {
      return NextResponse.json(
        { error: 'All PIN fields are required.' },
        { status: 400 }
      );
    }

    if (!/^\d{6}$/.test(currentPin)) {
      return NextResponse.json(
        { error: 'Current PIN must be exactly 6 digits.' },
        { status: 400 }
      );
    }

    if (!/^\d{6}$/.test(newPin)) {
      return NextResponse.json(
        { error: 'New PIN must be exactly 6 digits.' },
        { status: 400 }
      );
    }

    if (newPin !== confirmPin) {
      return NextResponse.json(
        { error: 'New PINs do not match.' },
        { status: 400 }
      );
    }

    const ownerRows = await sql`
      SELECT pin_hash
      FROM users
      WHERE id = ${Number(currentUser.userId)}
        AND role = 'OWNER'
        AND is_active = TRUE
      LIMIT 1
    `;

    if (!ownerRows.length) {
      return NextResponse.json(
        { error: 'Owner account not found.' },
        { status: 404 }
      );
    }

    if (!ownerRows[0].pin_hash) {
      return NextResponse.json(
        { error: 'Owner security PIN is not configured.' },
        { status: 400 }
      );
    }

    const pinValid = await verifyPassword(
      currentPin,
      String(ownerRows[0].pin_hash)
    );

    if (!pinValid) {
      return NextResponse.json(
        { error: 'Current PIN is incorrect.' },
        { status: 401 }
      );
    }

    const newPinHash = await hashPassword(newPin);

    await sql`
      UPDATE users
      SET
        pin_hash = ${newPinHash},
        updated_at = NOW()
      WHERE id = ${Number(currentUser.userId)}
        AND role = 'OWNER'
        AND is_active = TRUE
    `;

    return NextResponse.json({
      success: true,
      message: 'PIN changed successfully.',
    });
  } catch (error) {
    console.error('Owner PIN update error:', error);

    return NextResponse.json(
      { error: 'Unable to change PIN.' },
      { status: 500 }
    );
  }
}