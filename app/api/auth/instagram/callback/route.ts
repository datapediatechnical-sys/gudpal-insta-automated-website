import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { verifySession } from '@/lib/auth/session';

const GRAPH_API_VERSION = 'v27.0';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is not configured');
}

const sql = neon(databaseUrl);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');
  const errorDescription = searchParams.get('error_description');

  if (error) {
    return NextResponse.json(
      {
        error,
        errorDescription:
          errorDescription || 'Instagram authorization was denied.',
      },
      { status: 400 }
    );
  }

  if (!code) {
    return NextResponse.json(
      { error: 'Instagram authorization code is missing.' },
      { status: 400 }
    );
  }

  if (!state) {
    return NextResponse.json(
      { error: 'Instagram authorization state is missing.' },
      { status: 400 }
    );
  }

  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;
  const redirectUri = process.env.INSTAGRAM_REDIRECT_URI;

  if (!appId || !appSecret || !redirectUri) {
    return NextResponse.json(
      { error: 'Instagram OAuth configuration is incomplete.' },
      { status: 500 }
    );
  }

  try {
    const owner = await verifySession(state);

    if (!owner || owner.role !== 'OWNER') {
      return NextResponse.json(
        { error: 'Invalid Instagram authorization state.' },
        { status: 401 }
      );
    }

    const tokenUrl = new URL(
      `https://graph.facebook.com/${GRAPH_API_VERSION}/oauth/access_token`
    );

    tokenUrl.search = new URLSearchParams({
      client_id: appId,
      client_secret: appSecret,
      redirect_uri: redirectUri,
      code,
    }).toString();

    const tokenResponse = await fetch(tokenUrl.toString(), {
      method: 'GET',
    });

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok || !tokenData.access_token) {
      console.error(
        'Meta Unified Login token exchange error:',
        tokenData
      );

      return NextResponse.json(
        {
          error:
            tokenData?.error?.message ||
            'Unable to exchange Meta authorization code.',
        },
        { status: 502 }
      );
    }

    const accessToken = String(tokenData.access_token);

    const instagramAccountsResponse = await fetch(
      `https://graph.facebook.com/${GRAPH_API_VERSION}/me/assigned_instagram_accounts?fields=id,username&access_token=${encodeURIComponent(
        accessToken
      )}`
    );

    const instagramAccountsData =
      await instagramAccountsResponse.json();

    if (
      !instagramAccountsResponse.ok ||
      !Array.isArray(instagramAccountsData.data)
    ) {
      console.error(
        'Meta assigned Instagram accounts error:',
        instagramAccountsData
      );

      return NextResponse.json(
        {
          error:
            instagramAccountsData?.error?.message ||
            'Unable to retrieve the connected Instagram account.',
        },
        { status: 502 }
      );
    }

    if (instagramAccountsData.data.length === 0) {
      return NextResponse.json(
        {
          error:
            'No Instagram account was assigned to this Meta connection.',
        },
        { status: 400 }
      );
    }

    const instagramAccount = instagramAccountsData.data[0];

    const instagramUserId = String(instagramAccount.id);
    const instagramUsername = instagramAccount.username
      ? String(instagramAccount.username)
      : null;

    await sql`
      INSERT INTO instagram_connections (
        user_id,
        instagram_user_id,
        instagram_username,
        access_token,
        updated_at
      )
      VALUES (
        ${Number(owner.userId)},
        ${instagramUserId},
        ${instagramUsername},
        ${accessToken},
        NOW()
      )
      ON CONFLICT (user_id)
      DO UPDATE SET
        instagram_user_id = EXCLUDED.instagram_user_id,
        instagram_username = EXCLUDED.instagram_username,
        access_token = EXCLUDED.access_token,
        updated_at = NOW()
    `;

    return NextResponse.redirect(
      new URL(
        '/admin?view=Instagram%20Publish&instagram=connected',
        'http://localhost:3000'
      )
    );
  } catch (error) {
    console.error('Instagram Unified Login callback error:', error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Unable to complete Instagram authorization.',
      },
      { status: 500 }
    );
  }
}