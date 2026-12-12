import 'dotenv/config';
import express from 'express';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApp } from './app.ts';

const app = createApp(process.env.APP_URL);
const server = createServer(app);
const port = Number(process.env.PORT) || 3000;
const dev = process.argv.includes('--dev');

if (dev) {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true, hmr: { server } },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  const dist = resolve(import.meta.dirname, '../dist');
  const index = resolve(dist, 'index.html');
  if (!existsSync(index)) throw new Error('Run npm run build before npm start.');
  app.use('/assets', express.static(resolve(dist, 'assets'), { immutable: true, maxAge: '1y' }));
  app.use(express.static(dist));
  app.get('*', (req, res) => {
    if (/^\/(?:assets|images)\//.test(req.path) || /\.[^/]+$/.test(req.path)) {
      res.sendStatus(404);
      return;
    }
    res.sendFile(index);
  });
}

server.listen(port, process.env.HOST || (dev ? '127.0.0.1' : '0.0.0.0'), () => {
  console.log(`GAMMBAZ preview is listening on port ${port}`);
});
