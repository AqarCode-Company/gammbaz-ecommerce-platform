import { FirestoreClient } from './firestore.ts';
import { getGoogleAccessToken, parseServiceAccount, verifyFirebaseIdToken, type ServiceAccount } from './googleAuth.ts';

export interface Env {
  FIREBASE_SERVICE_ACCOUNT?: string;
  FIREBASE_PROJECT_ID?: string;
  ADMIN_EMAILS?: string;
}

let cached: { client: FirestoreClient; projectId: string; accountEmail: string } | null = null;

export function projectIdFor(env: Env, account: ServiceAccount): string {
  return env.FIREBASE_PROJECT_ID?.trim() || account.project_id;
}

export function getStore(env: Env): FirestoreClient {
  const raw = env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('The order service is not configured: FIREBASE_SERVICE_ACCOUNT is missing.');
  const account = parseServiceAccount(raw);
  if (cached && cached.accountEmail === account.client_email && cached.projectId === projectIdFor(env, account)) {
    return cached.client;
  }
  const client = new FirestoreClient(projectIdFor(env, account), () => getGoogleAccessToken(account));
  cached = { client, projectId: projectIdFor(env, account), accountEmail: account.client_email };
  return client;
}

export function getProjectId(env: Env): string {
  const raw = env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('The order service is not configured: FIREBASE_SERVICE_ACCOUNT is missing.');
  return projectIdFor(env, parseServiceAccount(raw));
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

export async function requireAdmin(request: Request, env: Env, store: FirestoreClient): Promise<AdminIdentity | Response> {
  const header = request.headers.get('authorization') ?? '';
  const token = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
  if (!token) return failure(401, 'Sign in as the store owner to manage orders.');

  let user;
  try {
    user = await verifyFirebaseIdToken(token, getProjectId(env));
  } catch {
    return failure(401, 'Your sign-in could not be verified. Sign in again.');
  }

  const allowedEmails = (env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
  if (user.email && allowedEmails.includes(user.email.toLowerCase())) {
    return { uid: user.uid, email: user.email };
  }

  const adminDoc = await store.getDocument(`admins/${user.uid}`);
  if (adminDoc) return { uid: user.uid, email: user.email };

  return failure(403, 'This account is not allowed to manage orders.');
}
