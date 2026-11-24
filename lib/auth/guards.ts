import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { verifySession, type SessionPayload } from '@/lib/auth/session';

const SESSION_COOKIE = 'gudpals_session';

export async function getCurrentUser(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  return verifySession(token);
}

export async function requireOwner(): Promise<SessionPayload> {
  const user = await getCurrentUser();

  if (!user || user.role !== 'OWNER') {
    notFound();
  }

  return user;
}