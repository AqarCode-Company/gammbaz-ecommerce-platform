export interface FirebaseUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
}

const encoder = new TextEncoder();

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return copy;
}

function base64UrlDecode(value: string): string {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  return atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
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
  const signatureBytes = Uint8Array.from(base64UrlDecode(signaturePart), (char: string) => char.charCodeAt(0));
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    toArrayBuffer(signatureBytes),
    toArrayBuffer(encoder.encode(`${headerPart}.${payloadPart}`)),
  );
  if (!valid) throw new Error('Sign-in token signature is not valid.');

  const claims = JSON.parse(base64UrlDecode(payloadPart)) as {
    sub?: string;
    aud?: string;
    iss?: string;
    exp?: number;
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
