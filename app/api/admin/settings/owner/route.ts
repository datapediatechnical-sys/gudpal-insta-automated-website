import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { requireOwner } from '@/lib/auth/guards';
import { verifyPassword } from '@/lib/auth/password';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is not configured');
}

const sql = neon(databaseUrl);

export async function PATCH(request: Request) {
  try {
    const currentUser = await requireOwner();

    const body = await request.json();

    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const currentPassword = String(body.currentPassword ?? '');
    const currentPin = String(body.currentPin ?? '');

    if (!name || !email || !currentPassword || !currentPin) {
      return NextResponse.json(
        { error: 'All required fields must be provided.' },
        { status: 400 }
      );
    }

    if (!/^\d{6}$/.test(currentPin)) {
      return NextResponse.json(
        { error: 'Current PIN must be exactly 6 digits.' },
        { status: 400 }
      );
    }

    const ownerRows = await sql`
      SELECT
        id,
        name,
        email,
        password_hash,
        pin_hash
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

    const owner = ownerRows[0];

    const passwordValid = await verifyPassword(
      currentPassword,
      String(owner.password_hash)
    );

    if (!passwordValid) {
      return NextResponse.json(
        { error: 'Current password is incorrect.' },
        { status: 401 }
      );
    }

    if (!owner.pin_hash) {
      return NextResponse.json(
        { error: 'Owner security PIN is not configured.' },
        { status: 400 }
      );
    }

    const pinValid = await verifyPassword(
      currentPin,
      String(owner.pin_hash)
    );

    if (!pinValid) {
      return NextResponse.json(
        { error: 'Current PIN is incorrect.' },
        { status: 401 }
      );
    }

    const duplicateEmail = await sql`
      SELECT id
      FROM users
      WHERE email = ${email}
        AND id <> ${Number(currentUser.userId)}
      LIMIT 1
    `;

    if (duplicateEmail.length) {
      return NextResponse.json(
        { error: 'This email is already registered.' },
        { status: 409 }
      );
    }

    const updated = await sql`
      UPDATE users
      SET
        name = ${name},
        email = ${email},
        updated_at = NOW()
      WHERE id = ${Number(currentUser.userId)}
        AND role = 'OWNER'
        AND is_active = TRUE
      RETURNING id, name, email
    `;

    if (!updated.length) {
      return NextResponse.json(
        { error: 'Unable to update owner information.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      owner: {
        id: String(updated[0].id),
        name: String(updated[0].name),
        email: String(updated[0].email),
      },
    });
  } catch (error) {
    console.error('Owner information update error:', error);

    return NextResponse.json(
      { error: 'Unable to update owner information.' },
      { status: 500 }
    );
  }
}