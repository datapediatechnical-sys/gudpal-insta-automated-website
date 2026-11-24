import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';
import { requireOwner } from '@/lib/auth/guards';

const INSTAGRAM_API_VERSION = 'v27.0';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is not configured');
}

const sql = neon(databaseUrl);

export async function POST(request: Request) {
  try {
    const owner = await requireOwner();

    const body = await request.json();

    const eventId = Number(body.eventId);
    const imageUrl = String(body.imageUrl ?? '').trim();
    const caption = String(body.caption ?? '').trim();
    const hashtags = String(body.hashtags ?? '').trim();

    if (!Number.isInteger(eventId)) {
      return NextResponse.json(
        { error: 'Invalid event ID.' },
        { status: 400 }
      );
    }

    if (!imageUrl) {
      return NextResponse.json(
        { error: 'Event image is required.' },
        { status: 400 }
      );
    }

    if (!caption) {
      return NextResponse.json(
        { error: 'Caption is required.' },
        { status: 400 }
      );
    }

    const connections = await sql`
      SELECT
        instagram_user_id,
        instagram_username,
        access_token
      FROM instagram_connections
      WHERE user_id = ${Number(owner.userId)}
      LIMIT 1
    `;

    if (!connections.length) {
      return NextResponse.json(
        { error: 'Instagram is not connected. Please connect Instagram first.' },
        { status: 400 }
      );
    }

    const connection = connections[0];

    const accessToken = String(connection.access_token);
    const instagramUserId = String(connection.instagram_user_id);

    const fullCaption = [caption, hashtags]
      .filter(Boolean)
      .join('\n\n');

    const createContainerResponse = await fetch(
      `https://graph.facebook.com/${INSTAGRAM_API_VERSION}/${instagramUserId}/media`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image_url: imageUrl,
          caption: fullCaption,
          access_token: accessToken,
        }),
      }
    );

    const createContainerData = await createContainerResponse.json();

    if (!createContainerResponse.ok || !createContainerData.id) {
      console.error(
        'Instagram media container error:',
        createContainerData
      );

      return NextResponse.json(
        {
          error:
            createContainerData?.error?.message ||
            'Unable to create Instagram media container.',
        },
        { status: 502 }
      );
    }

    const creationId = createContainerData.id;

    const publishResponse = await fetch(
      `https://graph.facebook.com/${INSTAGRAM_API_VERSION}/${instagramUserId}/media_publish`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          creation_id: creationId,
          access_token: accessToken,
        }),
      }
    );

    const publishData = await publishResponse.json();

    if (!publishResponse.ok || !publishData.id) {
      console.error(
        'Instagram publish error:',
        publishData
      );

      return NextResponse.json(
        {
          error:
            publishData?.error?.message ||
            'Unable to publish the Instagram post.',
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Event published to Instagram successfully.',
      post: {
        eventId,
        imageUrl,
        caption: fullCaption,
        instagramMediaId: publishData.id,
        instagramUsername: connection.instagram_username,
      },
    });
  } catch (error) {
    console.error('Instagram publish error:', error);

    return NextResponse.json(
      { error: 'Unable to publish the event to Instagram.' },
      { status: 500 }
    );
  }
}