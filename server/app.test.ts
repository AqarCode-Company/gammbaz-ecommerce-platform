import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { createApp } from './app.ts';

async function withApp(run: (origin: string) => Promise<void>) {
  const server = createServer(createApp());
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const addr = server.address();
    assert(addr && typeof addr === 'object');
    await run(`http://127.0.0.1:${addr.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((err) => err ? reject(err) : resolve()));
  }
}

test('preview reports health and stays out of search results', async () => {
  await withApp(async (origin) => {
    const response = await fetch(`${origin}/api/health`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('x-robots-tag'), 'noindex');
    assert.deepEqual(await response.json(), { status: 'ok', brand: 'GAMMBAZ' });
  });
});

test('preview returns an explicit error for disabled store actions', async () => {
  await withApp(async (origin) => {
    for (const path of ['orders/guest', 'checkout/quote', 'payments/intent', 'contact', 'newsletter']) {
      const response = await fetch(`${origin}/api/${path}`, { method: 'POST' });
      assert.equal(response.status, 404);
      assert.match(response.headers.get('content-type') || '', /application\/json/);
    }
  });
});
