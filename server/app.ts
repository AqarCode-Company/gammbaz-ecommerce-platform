import express from 'express';
import { INITIAL_COLLECTIONS, INITIAL_PRODUCTS } from '../src/data/gammbazCatalog.ts';
import { resolveLiveEgpToUsdRate } from './exchangeRate.ts';

export function createApp(appUrl?: string) {
  const app = express();
  const canonical = appUrl?.trim() ? new URL(appUrl) : null;
  if (canonical && !['https:', 'http:'].includes(canonical.protocol)) {
    throw new Error('APP_URL must be an HTTP(S) origin.');
  }
  const baseUrl = canonical?.origin;
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', brand: 'GAMMBAZ' });
  });

  app.get('/api/exchange-rate', async (_req, res) => {
    const fx = await resolveLiveEgpToUsdRate();
    res.json({
      base: 'EGP',
      target: 'USD',
      egpToUsd: fx.egpToUsd,
      egpPerUsd: fx.egpPerUsd,
      source: fx.source,
      updatedAtIso: fx.updatedAtIso,
    });
  });

  app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not available in this preview.' }));

  if (baseUrl) {
    app.get('/robots.txt', (_req, res) => {
      res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`);
    });

    app.get('/sitemap.xml', (_req, res) => {
      const staticPaths = ['', '/shop', '/about', '/faq', '/contact', '/policies'];
      const collectionPaths = INITIAL_COLLECTIONS.map((c) => `/collections/${c.slug}`);
      const productPaths = INITIAL_PRODUCTS.filter((p) => p.published).map((p) => `/products/${p.slug}`);
      const allUrls = [...staticPaths, ...collectionPaths, ...productPaths];

      const xml = `<?xml version="1.0" encoding="UTF-8"?>
    <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    ${allUrls.map((p) => `  <url><loc>${baseUrl}${p}</loc></url>`).join('\n')}
    </urlset>`;
      res.type('application/xml').send(xml);
    });

  } else {
    app.get('/robots.txt', (_req, res) => res.type('text/plain').send('User-agent: *\nDisallow: /\n'));
    app.get('/sitemap.xml', (_req, res) => res.sendStatus(404));
  }
  return app;
}
