import { SignJWT, jwtVerify } from 'jose';

const SESSION_SECRET = process.env.AUTH_SESSION_SECRET;

if (!SESSION_SECRET) {
  throw new Error('AUTH_SESSION_SECRET is not configured');
}

const secret = new TextEncoder().encode(SESSION_SECRET);

export type AuthRole = 'USER' | 'OWNER';

export interface SessionPayload {
  userId: string;
  role: AuthRole;
  email: string;
}

export async function createSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    role: payload.role,
    email: payload.email,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret);
}

export async function verifySession(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret);

    if (
      typeof payload.userId !== 'string' ||
      typeof payload.role !== 'string' ||
      typeof payload.email !== 'string'
    ) {
      return null;
    }

    if (payload.role !== 'USER' && payload.role !== 'OWNER') {
      return null;
    }

    return {
      userId: payload.userId,
      role: payload.role,
      email: payload.email,
    };
  } catch {
    return null;
  }
}