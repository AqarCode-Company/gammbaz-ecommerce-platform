import type { PagesFunction } from '../../_lib/pages.ts';
import { INITIAL_COUPONS, INITIAL_PRODUCTS, INITIAL_SITE_SETTINGS } from '../../../src/data/gammbazCatalog.ts';
import { createOrder } from '../../_lib/orderService.ts';
import { OrderValidationError } from '../../_lib/orderLogic.ts';
import { failure, getStore, json, type Env } from '../../_lib/runtime.ts';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return failure(400, 'Send the order as JSON.');
  }

  const payload = (body ?? {}) as { customer?: unknown; items?: unknown; couponCode?: unknown };
  if (!payload.customer || typeof payload.customer !== 'object') {
    return failure(400, 'Delivery details are required.');
  }

  try {
    const store = getStore(env);
    const created = await createOrder({
      store,
      input: {
        customer: payload.customer as Record<string, string>,
        items: payload.items,
        couponCode: typeof payload.couponCode === 'string' ? payload.couponCode : undefined,
      },
      products: INITIAL_PRODUCTS,
      settings: INITIAL_SITE_SETTINGS,
      coupons: INITIAL_COUPONS,
    });
    return json(
      {
        orderNumber: created.orderNumber,
        status: 'pending',
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        subtotalEgp: created.order.subtotalEgp,
        discountEgp: created.order.discountEgp,
        shippingFeeEgp: created.order.shippingFeeEgp,
        totalEgp: created.order.totalEgp,
        itemCount: created.order.itemCount,
        createdAtIso: created.createdAtIso,
        deliveryEstimate: created.deliveryEstimate,
        returnWindowDays: created.returnWindowDays,
      },
      201,
    );
  } catch (error) {
    if (error instanceof OrderValidationError) return failure(400, error.message, error.fields);
    console.error('Order creation failed:', error instanceof Error ? error.message : error);
    return failure(503, 'The order service is unavailable right now. Please try again shortly.');
  }
};
