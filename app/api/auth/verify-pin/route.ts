import { NextRequest, NextResponse } from 'next/server';
import { findUserById } from '@/lib/auth/db';
import { verifyPassword } from '@/lib/auth/password';
import { createSession } from '@/lib/auth/session';
import { recordLogin } from '@/lib/auth/analytics';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const userId = String(body.userId ?? '').trim();
    const pin = String(body.pin ?? '');

    if (!userId || !pin) {
      return NextResponse.json(
        { error: 'User ID and PIN are required.' },
        { status: 400 }
      );
    }

    if (!/^\d{4}$|^\d{6}$/.test(pin)) {
      return NextResponse.json(
        { error: 'PIN must be 4 or 6 digits.' },
        { status: 400 }
      );
    }

    const user = await findUserById(userId);

    if (!user || !user.is_active || user.role !== 'OWNER' || !user.pin_hash) {
      return NextResponse.json(
        { error: 'Invalid PIN verification request.' },
        { status: 401 }
      );
    }

    const pinValid = await verifyPassword(pin, user.pin_hash);

    if (!pinValid) {
      return NextResponse.json(
        { error: 'Invalid PIN.' },
        { status: 401 }
      );
    }

    const token = await createSession({
      userId: user.id,
      role: user.role,
      email: user.email,
    });

    await recordLogin(user.id);

    const response = NextResponse.json({
      success: true,
      role: user.role,
    });

    response.cookies.set('gudpals_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error('PIN verification error:', error);

    return NextResponse.json(
      { error: 'Unable to process PIN verification request.' },
      { status: 500 }
    );
  }
}