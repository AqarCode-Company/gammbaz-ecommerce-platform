import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import {
  INITIAL_COLLECTIONS,
  INITIAL_COUPONS,
  INITIAL_PRODUCTS,
  INITIAL_SITE_SETTINGS,
} from './src/data/gammbazCatalog.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '256kb' }));

interface GuestOrderItem {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPriceEgp: number;
}

interface GuestOrder {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  city: string;
  address: string;
  notes?: string;
  paymentMethod: 'cod' | 'paymob_card' | 'fawry';
  paymentStatus: 'pending' | 'awaiting_verification';
  status: 'pending';
  subtotalEgp: number;
  shippingFeeEgp: number;
  discountEgp: number;
  totalEgp: number;
  couponCode?: string;
  items: GuestOrderItem[];
  createdAtIso: string;
}

const newsletterSubscribers: Array<{ email: string; name?: string; subscribedAt: string }> = [];
const contactSubmissions: Array<{ id: string; name: string; email: string; subject: string; message: string; createdAt: string }> = [];
const guestOrders = new Map<string, GuestOrder>();

function computeQuote(
  items: Array<{ productId: string; quantity: number }>,
  city: string,
  couponCode?: string,
) {
  const catalogById = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p]));
  const validatedItems: GuestOrderItem[] = [];
  let subtotalEgp = 0;

  for (const item of items) {
    if (!item || typeof item.productId !== 'string' || typeof item.quantity !== 'number') {
      continue;
    }
    const qty = Math.max(1, Math.min(20, Math.floor(item.quantity)));
    const product = catalogById.get(item.productId);
    if (!product || !product.published || product.availability === 'sold_out' || product.stock <= 0) {
      throw new Error(`Item "${item.productId}" is currently unavailable.`);
    }
    const unitPriceEgp =
      product.salePriceEgp != null && product.salePriceEgp < product.priceEgp
        ? product.salePriceEgp
        : product.priceEgp;
    subtotalEgp += unitPriceEgp * qty;
    validatedItems.push({
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      quantity: qty,
      unitPriceEgp,
    });
  }

  if (validatedItems.length === 0) {
    throw new Error('Your cart is empty.');
  }

  let discountEgp = 0;
  let appliedCoupon: string | undefined;
  const cleanCode = couponCode?.trim().toUpperCase();
  if (cleanCode) {
    const coupon = INITIAL_COUPONS.find((c) => c.code === cleanCode && c.active);
    if (coupon && subtotalEgp >= coupon.minOrderEgp) {
      discountEgp =
        coupon.discountType === 'percentage'
          ? Math.round((subtotalEgp * coupon.value) / 100)
          : Math.min(subtotalEgp, coupon.value);
      appliedCoupon = coupon.code;
    }
  }

  const normalizedCity = city.trim().toLowerCase();
  const isCairoZone =
    normalizedCity.includes('cairo') ||
    normalizedCity.includes('giza') ||
    normalizedCity.includes('maadi') ||
    normalizedCity.includes('zamalek') ||
    normalizedCity.includes('new cairo') ||
    normalizedCity.includes('sheikh zayed');

  const netAfterDiscount = Math.max(0, subtotalEgp - discountEgp);
  const baseShipping = isCairoZone
    ? INITIAL_SITE_SETTINGS.cairoShippingEgp
    : INITIAL_SITE_SETTINGS.otherGovShippingEgp;
  const shippingFeeEgp =
    netAfterDiscount >= INITIAL_SITE_SETTINGS.freeShippingThresholdEgp ? 0 : baseShipping;

  const totalEgp = netAfterDiscount + shippingFeeEgp;

  return {
    items: validatedItems,
    subtotalEgp,
    discountEgp,
    shippingFeeEgp,
    totalEgp,
    appliedCoupon,
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', brand: 'GAMMBAZ' });
});

app.post('/api/checkout/quote', (req, res) => {
  try {
    const { items, city = 'Cairo', couponCode } = req.body ?? {};
    if (!Array.isArray(items)) {
      res.status(400).json({ error: 'Items array is required.' });
      return;
    }
    const quote = computeQuote(items, String(city), typeof couponCode === 'string' ? couponCode : undefined);
    res.json(quote);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to calculate quote.' });
  }
});

app.post('/api/orders/guest', (req, res) => {
  try {
    const {
      items,
      customerName,
      customerEmail,
      customerPhone,
      city,
      address,
      notes,
      paymentMethod = 'cod',
      couponCode,
    } = req.body ?? {};

    if (
      !Array.isArray(items) ||
      typeof customerName !== 'string' ||
      customerName.trim().length < 2 ||
      typeof customerEmail !== 'string' ||
      !customerEmail.includes('@') ||
      typeof customerPhone !== 'string' ||
      customerPhone.trim().length < 7 ||
      typeof city !== 'string' ||
      city.trim().length < 2 ||
      typeof address !== 'string' ||
      address.trim().length < 5
    ) {
      res.status(400).json({ error: 'Please complete all required delivery and contact details.' });
      return;
    }

    const allowedMethods = ['cod', 'paymob_card', 'fawry'] as const;
    const method = allowedMethods.includes(paymentMethod) ? paymentMethod : 'cod';

    const quote = computeQuote(items, city, typeof couponCode === 'string' ? couponCode : undefined);
    const suffix = crypto.randomInt(100000, 999999);
    const orderNumber = `GMB-${suffix}`;

    const order: GuestOrder = {
      orderNumber,
      customerName: customerName.trim().slice(0, 120),
      customerEmail: customerEmail.trim().slice(0, 200),
      customerPhone: customerPhone.trim().slice(0, 30),
      city: city.trim().slice(0, 80),
      address: address.trim().slice(0, 350),
      notes: typeof notes === 'string' ? notes.trim().slice(0, 400) : undefined,
      paymentMethod: method,
      paymentStatus: method === 'cod' ? 'pending' : 'awaiting_verification',
      status: 'pending',
      subtotalEgp: quote.subtotalEgp,
      shippingFeeEgp: quote.shippingFeeEgp,
      discountEgp: quote.discountEgp,
      totalEgp: quote.totalEgp,
      couponCode: quote.appliedCoupon,
      items: quote.items,
      createdAtIso: new Date().toISOString(),
    };

    guestOrders.set(orderNumber, order);
    res.status(201).json({ order });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to place order.' });
  }
});

app.get('/api/orders/:orderNumber', (req, res) => {
  const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
  const order = guestOrders.get(orderNumber);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  res.json({ order });
});

app.post('/api/payments/intent', (req, res) => {
  const { paymentMethod } = req.body ?? {};
  const paymobConfigured = Boolean(process.env.PAYMOB_API_KEY && process.env.PAYMOB_INTEGRATION_ID);
  if (paymentMethod === 'cod') {
    res.json({
      provider: 'cod',
      configured: true,
      message: 'Cash on Delivery confirmed upon courier arrival.',
    });
    return;
  }
  if (!paymobConfigured) {
    res.json({
      provider: paymentMethod || 'paymob_card',
      configured: false,
      mode: 'awaiting_merchant_verification',
      message:
        'Online card/Fawry gateway credentials are not configured in this environment. Order will be recorded as awaiting payment verification.',
    });
    return;
  }
  res.json({
    provider: paymentMethod,
    configured: true,
    mode: 'gateway_ready',
  });
});

app.post('/api/newsletter', (req, res) => {
  const { email, name, consent } = req.body ?? {};
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (consent !== true) {
    res.status(400).json({ error: 'Please confirm privacy consent before subscribing.' });
    return;
  }
  const normalized = email.trim().toLowerCase();
  const exists = newsletterSubscribers.some((s) => s.email === normalized);
  if (!exists) {
    newsletterSubscribers.push({
      email: normalized,
      name: typeof name === 'string' ? name.trim().slice(0, 80) : undefined,
      subscribedAt: new Date().toISOString(),
    });
  }
  res.status(201).json({
    subscribed: true,
    message: 'Welcome to GAMMBAZ. You are subscribed to seasonal scent releases.',
  });
});

app.post('/api/contact', (req, res) => {
  const { name, email, subject, message } = req.body ?? {};
  if (
    typeof name !== 'string' ||
    name.trim().length < 2 ||
    typeof email !== 'string' ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    typeof subject !== 'string' ||
    subject.trim().length < 2 ||
    typeof message !== 'string' ||
    message.trim().length < 5
  ) {
    res.status(400).json({ error: 'Please complete all required inquiry fields.' });
    return;
  }
  const id = `MSG-${crypto.randomInt(10000, 99999)}`;
  contactSubmissions.push({
    id,
    name: name.trim().slice(0, 100),
    email: email.trim().slice(0, 200),
    subject: subject.trim().slice(0, 160),
    message: message.trim().slice(0, 1500),
    createdAt: new Date().toISOString(),
  });
  res.status(201).json({
    id,
    received: true,
    message: 'Thank you for reaching out. Our studio team will respond within 1–2 business days.',
  });
});

app.get('/robots.txt', (_req, res) => {
  const baseUrl = process.env.APP_URL || 'https://gammbaz.com';
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`);
});

app.get('/sitemap.xml', (_req, res) => {
  const baseUrl = (process.env.APP_URL || 'https://gammbaz.com').replace(/\/$/, '');
  const staticPaths = ['', '/shop', '/about', '/faq', '/contact', '/policies'];
  const collectionPaths = INITIAL_COLLECTIONS.map((c) => `/collections/${c.slug}`);
  const productPaths = INITIAL_PRODUCTS.map((p) => `/products/${p.slug}`);
  const allUrls = [...staticPaths, ...collectionPaths, ...productPaths];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls.map((p) => `  <url><loc>${baseUrl}${p}</loc></url>`).join('\n')}
</urlset>`;
  res.type('application/xml').send(xml);
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GAMMBAZ storefront server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
