import { FirestoreConflictError, type DocumentSnapshot, type FirestoreFields, type Write } from '../functions/_lib/firestore.ts';

export class FakeStore {
  private docs = new Map<string, { fields: FirestoreFields; version: number }>();
  private version = 0;
  public commits = 0;
  public failNextCommit: FirestoreConflictError | null = null;

  seed(path: string, fields: FirestoreFields) {
    this.version += 1;
    this.docs.set(path, { fields, version: this.version });
  }

  raw(path: string) {
    return this.docs.get(path) ?? null;
  }

  async getDocument(path: string): Promise<DocumentSnapshot | null> {
    const entry = this.docs.get(path);
    if (!entry) return null;
    return { name: path, updateTime: `t${entry.version}`, fields: entry.fields };
  }

  async listDocuments(collectionPath: string): Promise<DocumentSnapshot[]> {
    const prefix = `${collectionPath}/`;
    const out: DocumentSnapshot[] = [];
    for (const [path, entry] of this.docs) {
      const rest = path.startsWith(prefix) ? path.slice(prefix.length) : '';
      if (!rest || rest.includes('/')) continue;
      out.push({ name: path, updateTime: `t${entry.version}`, fields: entry.fields });
    }
    return out;
  }

  async commit(writes: Write[]): Promise<void> {
    this.commits += 1;
    if (this.failNextCommit) {
      const error = this.failNextCommit;
      this.failNextCommit = null;
      throw error;
    }
    for (const write of writes) {
      const existing = this.docs.get(write.update.name);
      const precondition = write.currentDocument;
      if (precondition?.exists === false && existing) throw new FirestoreConflictError();
      if (precondition?.updateTime && (!existing || `t${existing.version}` !== precondition.updateTime)) {
        throw new FirestoreConflictError();
      }
    }
    for (const write of writes) {
      const existing = this.docs.get(write.update.name);
      const fields = write.updateMask
        ? { ...(existing?.fields ?? {}), ...write.update.fields }
        : write.update.fields;
      this.version += 1;
      this.docs.set(write.update.name, { fields, version: this.version });
    }
  }
}
