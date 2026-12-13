import type { PagesFunction } from '../../_lib/pages.ts';
import { lookupOrder } from '../../_lib/orderStoreD1.ts';
import { failure, getDb, json, type Env } from '../../_lib/runtime.ts';

export const onRequestGet: PagesFunction<Env> = async ({ params, request, env }) => {
  const orderNumber = typeof params.orderNumber === 'string' ? params.orderNumber : '';
  const contact = new URL(request.url).searchParams.get('contact') ?? '';
  if (!contact.trim()) return failure(400, 'Enter the email or phone used for this order.');

  try {
    const db = getDb(env);
    const order = await lookupOrder({ db, orderNumber, contact });
    if (!order) return failure(404, 'No order matches that number and contact.');
    return json(order);
  } catch (error) {
    console.error('Order lookup failed:', error instanceof Error ? error.message : error);
    return failure(503, 'Order lookup is unavailable right now. Please try again shortly.');
  }
};
