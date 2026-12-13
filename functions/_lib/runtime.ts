import type { D1Database } from './d1.ts';
import { verifyFirebaseIdToken } from './googleAuth.ts';

export interface Env {
  DB?: D1Database;
  FIREBASE_PROJECT_ID?: string;
  ADMIN_EMAILS?: string;
}

export function getDb(env: Env): D1Database {
  if (!env.DB) throw new Error('The order database is not bound. Add the D1 binding named DB to the Pages project.');
  return env.DB;
}

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
    },
  });
}

export function failure(status: number, error: string, fields?: Record<string, string>): Response {
  return json(fields ? { error, fields } : { error }, status);
}

export interface AdminIdentity {
  uid: string;
  email: string | null;
}

export async function requireAdmin(request: Request, env: Env): Promise<AdminIdentity | Response> {
  const header = request.headers.get('authorization') ?? '';
  const token = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
  if (!token) return failure(401, 'Sign in as the store owner to manage orders.');

  const projectId = env.FIREBASE_PROJECT_ID?.trim();
  if (!projectId) return failure(503, 'Admin access is not configured on this deployment.');

  let user;
  try {
    user = await verifyFirebaseIdToken(token, projectId);
  } catch {
    return failure(401, 'Your sign-in could not be verified. Sign in again.');
  }

  const allowed = (env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
  if (user.email && allowed.includes(user.email.toLowerCase())) {
    return { uid: user.uid, email: user.email };
  }
  return failure(403, 'This account is not allowed to manage orders.');
}
