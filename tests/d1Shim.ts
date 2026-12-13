import { DatabaseSync } from 'node:sqlite';
import type { D1Database, D1PreparedStatement, D1Result } from '../functions/_lib/d1.ts';

export function createD1(schema: string): { db: D1Database; raw: DatabaseSync } {
  const raw = new DatabaseSync(':memory:');
  raw.exec(schema);

  const makeStatement = (query: string, values: unknown[] = []): D1PreparedStatement => ({
    bind(...next: unknown[]) {
      return makeStatement(query, next);
    },
    async first<T = Record<string, unknown>>() {
      const row = raw.prepare(query).get(...(values as never[]));
      return (row as T) ?? null;
    },
    async all<T = Record<string, unknown>>() {
      const rows = raw.prepare(query).all(...(values as never[]));
      return { success: true, results: rows as T[], meta: { changes: rows.length } } satisfies D1Result<T>;
    },
    async run() {
      const info = raw.prepare(query).run(...(values as never[]));
      return { success: true, meta: { changes: Number(info.changes) } };
    },
  });

  const db: D1Database = {
    prepare(query: string) {
      return makeStatement(query);
    },
    async batch(statements: D1PreparedStatement[]) {
      raw.exec('BEGIN');
      try {
        const results: D1Result[] = [];
        for (const statement of statements) results.push(await statement.run());
        raw.exec('COMMIT');
        return results;
      } catch (error) {
        raw.exec('ROLLBACK');
        throw error;
      }
    },
    async exec(query: string) {
      raw.exec(query);
      return { count: 1 };
    },
  };

  return { db, raw };
}
