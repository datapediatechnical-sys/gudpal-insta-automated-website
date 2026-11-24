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

    const currentPassword = String(body.currentPassword ?? '');
    const newPassword = String(body.newPassword ?? '');
    const confirmPassword = String(body.confirmPassword ?? '');

    if (!currentPassword || !newPassword || !confirmPassword) {
      return NextResponse.json(
        { error: 'All password fields are required.' },
        { status: 400 }
      );
    }

    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: 'New password must be at least 8 characters long.' },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: 'New passwords do not match.' },
        { status: 400 }
      );
    }

    const ownerRows = await sql`
      SELECT password_hash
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

    const passwordValid = await verifyPassword(
      currentPassword,
      String(ownerRows[0].password_hash)
    );

    if (!passwordValid) {
      return NextResponse.json(
        { error: 'Current password is incorrect.' },
        { status: 401 }
      );
    }

    const newPasswordHash = await hashPassword(newPassword);

    await sql`
      UPDATE users
      SET
        password_hash = ${newPasswordHash},
        updated_at = NOW()
      WHERE id = ${Number(currentUser.userId)}
        AND role = 'OWNER'
        AND is_active = TRUE
    `;

    return NextResponse.json({
      success: true,
      message: 'Password changed successfully.',
    });
  } catch (error) {
    console.error('Owner password update error:', error);

    return NextResponse.json(
      { error: 'Unable to change password.' },
      { status: 500 }
    );
  }
}