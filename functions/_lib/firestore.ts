export type FirestoreValue =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { stringValue: string }
  | { timestampValue: string }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

export type FirestoreFields = Record<string, FirestoreValue>;

export interface DocumentSnapshot {
  name: string;
  updateTime: string;
  fields: FirestoreFields;
}

export interface Write {
  update: { name: string; fields: FirestoreFields };
  updateMask?: { fieldPaths: string[] };
  currentDocument?: { exists?: boolean; updateTime?: string };
}

export class FirestoreConflictError extends Error {
  constructor(message = 'Firestore precondition failed.') {
    super(message);
    this.name = 'FirestoreConflictError';
  }
}

export function toValue(value: unknown): FirestoreValue {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toValue) } };
  return { mapValue: { fields: toFields(value as Record<string, unknown>) } };
}

export function toFields(input: Record<string, unknown>): FirestoreFields {
  const fields: FirestoreFields = {};
  for (const [key, value] of Object.entries(input)) fields[key] = toValue(value);
  return fields;
}

export function fromValue(value: FirestoreValue | undefined): unknown {
  if (!value) return undefined;
  if ('nullValue' in value) return null;
  if ('booleanValue' in value) return value.booleanValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('stringValue' in value) return value.stringValue;
  if ('timestampValue' in value) return value.timestampValue;
  if ('arrayValue' in value) return (value.arrayValue.values ?? []).map(fromValue);
  return fromFields(value.mapValue.fields ?? {});
}

export function fromFields(fields: FirestoreFields): Record<string, unknown> {
  const output: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) output[key] = fromValue(value);
  return output;
}

export function decodeFields(fields: FirestoreFields): Record<string, unknown> {
  return fromFields(fields);
}

export class FirestoreClient {
  private readonly base: string;
  constructor(
    projectId: string,
    private readonly accessToken: () => Promise<string>,
  ) {
    this.base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
  }

  private async headers(): Promise<Record<string, string>> {
    return {
      authorization: `Bearer ${await this.accessToken()}`,
      'content-type': 'application/json',
    };
  }

  async getDocument(path: string): Promise<DocumentSnapshot | null> {
    const response = await fetch(`${this.base}/${path}`, { headers: await this.headers() });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Firestore read failed (${response.status}).`);
    return (await response.json()) as DocumentSnapshot;
  }

  async listDocuments(collectionPath: string, pageSize = 50): Promise<DocumentSnapshot[]> {
    const url = new URL(`${this.base}/${collectionPath}`);
    url.searchParams.set('pageSize', String(pageSize));
    const response = await fetch(url.toString(), { headers: await this.headers() });
    if (response.status === 404) return [];
    if (!response.ok) throw new Error(`Firestore query failed (${response.status}).`);
    const payload = (await response.json()) as { documents?: DocumentSnapshot[] };
    return payload.documents ?? [];
  }

  async commit(writes: Write[]): Promise<void> {
    const response = await fetch(`${this.base}:commit`, {
      method: 'POST',
      headers: await this.headers(),
      body: JSON.stringify({ writes }),
    });
    if (response.status === 409 || response.status === 412) throw new FirestoreConflictError();
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`Firestore write failed (${response.status}): ${detail.slice(0, 300)}`);
    }
  }
}
