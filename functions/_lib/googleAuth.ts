export interface ServiceAccount {
  client_email: string;
  private_key: string;
  project_id: string;
  token_uri?: string;
}

export interface FirebaseUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
}

const encoder = new TextEncoder();

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(value: string): string {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  return atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return copy;
}

function pemToDer(pem: string): Uint8Array {
  const body = pem.replace(/-----BEGIN PRIVATE KEY-----/, '').replace(/-----END PRIVATE KEY-----/, '').replace(/\s+/g, '');
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function parseServiceAccount(raw: string): ServiceAccount {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('FIREBASE_SERVICE_ACCOUNT is not valid JSON.');
  }
  const account = parsed as Partial<ServiceAccount>;
  if (!account.client_email || !account.private_key || !account.project_id) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT is missing client_email, private_key or project_id.');
  }
  return {
    client_email: account.client_email,
    private_key: account.private_key,
    project_id: account.project_id,
    token_uri: account.token_uri ?? 'https://oauth2.googleapis.com/token',
  };
}

let cachedAccessToken: { token: string; expiresAt: number; subject: string } | null = null;

export async function getGoogleAccessToken(account: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cachedAccessToken && cachedAccessToken.subject === account.client_email && cachedAccessToken.expiresAt - 60 > now) {
    return cachedAccessToken.token;
  }

  const header = base64UrlEncode(encoder.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const claims = base64UrlEncode(
    encoder.encode(
      JSON.stringify({
        iss: account.client_email,
        scope: 'https://www.googleapis.com/auth/datastore',
        aud: account.token_uri ?? 'https://oauth2.googleapis.com/token',
        iat: now,
        exp: now + 3600,
      }),
    ),
  );
  const key = await crypto.subtle.importKey(
    'pkcs8',
    toArrayBuffer(pemToDer(account.private_key)),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    toArrayBuffer(encoder.encode(`${header}.${claims}`)),
  );
  const assertion = `${header}.${claims}.${base64UrlEncode(new Uint8Array(signature))}`;

  const response = await fetch(account.token_uri ?? 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });
  if (!response.ok) {
    throw new Error(`Google token exchange failed with status ${response.status}.`);
  }
  const payload = (await response.json()) as { access_token?: string; expires_in?: number };
  if (!payload.access_token) throw new Error('Google token exchange returned no access token.');
  cachedAccessToken = {
    token: payload.access_token,
    expiresAt: now + (payload.expires_in ?? 3600),
    subject: account.client_email,
  };
  return payload.access_token;
}

interface JwkKey {
  kid?: string;
  kty?: string;
  n?: string;
  e?: string;
}

let cachedJwks: { keys: JwkKey[]; fetchedAt: number } | null = null;

async function firebaseJwks(): Promise<JwkKey[]> {
  const now = Date.now();
  if (cachedJwks && now - cachedJwks.fetchedAt < 60 * 60 * 1000) return cachedJwks.keys;
  const response = await fetch(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',
  );
  if (!response.ok) throw new Error('Could not load Firebase signing keys.');
  const payload = (await response.json()) as { keys?: JwkKey[] };
  cachedJwks = { keys: payload.keys ?? [], fetchedAt: now };
  return cachedJwks.keys;
}

export async function verifyFirebaseIdToken(idToken: string, projectId: string): Promise<FirebaseUser> {
  const parts = idToken.split('.');
  if (parts.length !== 3) throw new Error('Malformed sign-in token.');
  const [headerPart, payloadPart, signaturePart] = parts;

  const header = JSON.parse(base64UrlDecode(headerPart)) as { alg?: string; kid?: string };
  if (header.alg !== 'RS256' || !header.kid) throw new Error('Unsupported sign-in token.');

  const keys = await firebaseJwks();
  const jwk = keys.find((key) => key.kid === header.kid);
  if (!jwk || !jwk.n || !jwk.e) throw new Error('Unknown sign-in key.');

  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  const signature = Uint8Array.from(base64UrlDecode(signaturePart), (char) => char.charCodeAt(0));
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    toArrayBuffer(signature),
    toArrayBuffer(encoder.encode(`${headerPart}.${payloadPart}`)),
  );
  if (!valid) throw new Error('Sign-in token signature is not valid.');

  const claims = JSON.parse(base64UrlDecode(payloadPart)) as {
    sub?: string;
    aud?: string;
    iss?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
    user_id?: string;
  };
  const now = Math.floor(Date.now() / 1000);
  if (claims.aud !== projectId) throw new Error('Sign-in token is for another project.');
  if (claims.iss !== `https://securetoken.google.com/${projectId}`) throw new Error('Sign-in token issuer is wrong.');
  if (typeof claims.exp !== 'number' || claims.exp < now) throw new Error('Sign-in token has expired.');
  const uid = claims.sub ?? claims.user_id;
  if (!uid) throw new Error('Sign-in token has no subject.');

  return {
    uid,
    email: typeof claims.email === 'string' ? claims.email : null,
    emailVerified: claims.email_verified === true,
  };
}
