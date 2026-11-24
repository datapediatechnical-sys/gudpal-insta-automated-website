import { NextResponse } from 'next/server';
import { createSession } from '@/lib/auth/session';
import { getCurrentUser } from '@/lib/auth/guards';

export async function GET() {
  const appId = process.env.META_APP_ID;
  const configId = process.env.META_INSTAGRAM_CONFIG_ID;
  const redirectUri = process.env.INSTAGRAM_REDIRECT_URI;

  if (!appId || !configId || !redirectUri) {
    return NextResponse.json(
      { error: 'Instagram OAuth configuration is incomplete.' },
      { status: 500 }
    );
  }

  const owner = await getCurrentUser();

  if (!owner || owner.role !== 'OWNER') {
    return NextResponse.json(
      { error: 'Owner authentication is required.' },
      { status: 401 }
    );
  }

  const state = await createSession({
    userId: owner.userId,
    role: owner.role,
    email: owner.email,
  });

  const params = new URLSearchParams();

  params.set('client_id', appId);
  params.set('config_id', configId);
  params.set('display', 'popup');
  params.set('override_default_response_type', 'true');
  params.set('redirect_uri', redirectUri);
  params.set('response_type', 'code');
  params.set('state', state);
  params.set('prompt', 'login');

  return NextResponse.redirect(
    `https://www.facebook.com/dialog/oauth?${params.toString()}`
  );
}