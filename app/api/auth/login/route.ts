import { NextRequest, NextResponse } from 'next/server';
import { findUserByEmail, updateLastLogin } from '@/lib/auth/db';
import { verifyPassword } from '@/lib/auth/password';
import { createSession } from '@/lib/auth/session';
import { recordLogin } from '@/lib/auth/analytics';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    const user = await findUserByEmail(email);

    if (!user || !user.is_active) {
      return NextResponse.json(
        { error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    const passwordValid = await verifyPassword(
      password,
      user.password_hash
    );

    if (!passwordValid) {
      return NextResponse.json(
        { error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    if (user.role === 'OWNER') {
      return NextResponse.json({
        requiresPin: true,
        userId: user.id,
      });
    }

    const token = await createSession({
      userId: user.id,
      role: user.role,
      email: user.email,
    });

    await updateLastLogin(user.id);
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
    console.error('Login error:', error);

    return NextResponse.json(
      { error: 'Unable to process login request.' },
      { status: 500 }
    );
  }
}