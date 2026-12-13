import type { PagesFunction } from '../../_lib/pages.ts';
import { lookupOrder } from '../../_lib/orderService.ts';
import { failure, getStore, json, type Env } from '../../_lib/runtime.ts';

export const onRequestGet: PagesFunction<Env> = async ({ params, request, env }) => {
  const orderNumber = typeof params.orderNumber === 'string' ? params.orderNumber : '';
  const contact = new URL(request.url).searchParams.get('contact') ?? '';
  if (!contact.trim()) return failure(400, 'Enter the email or phone used for this order.');

  try {
    const store = getStore(env);
    const order = await lookupOrder({ store, orderNumber, contact });
    if (!order) return failure(404, 'No order matches that number and contact.');
    return json(order);
  } catch (error) {
    console.error('Order lookup failed:', error instanceof Error ? error.message : error);
    return failure(503, 'Order lookup is unavailable right now. Please try again shortly.');
  }
};
