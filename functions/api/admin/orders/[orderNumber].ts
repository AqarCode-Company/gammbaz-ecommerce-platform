import type { PagesFunction } from '../../../_lib/pages.ts';
import { isOrderStatus, isPaymentStatus, updateOrderStatus } from '../../../_lib/orderService.ts';
import { OrderValidationError } from '../../../_lib/orderLogic.ts';
import { failure, getStore, json, requireAdmin, type Env } from '../../../_lib/runtime.ts';

export const onRequestPatch: PagesFunction<Env> = async ({ params, request, env }) => {
  const orderNumber = typeof params.orderNumber === 'string' ? params.orderNumber : '';
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return failure(400, 'Send the update as JSON.');
  }
  const payload = (body ?? {}) as { status?: unknown; paymentStatus?: unknown };
  if (!isOrderStatus(payload.status)) return failure(400, 'Choose a valid order status.');
  if (payload.paymentStatus !== undefined && !isPaymentStatus(payload.paymentStatus)) {
    return failure(400, 'Choose a valid payment status.');
  }

  try {
    const store = getStore(env);
    const admin = await requireAdmin(request, env, store);
    if (admin instanceof Response) return admin;

    const result = await updateOrderStatus({
      store,
      orderNumber,
      status: payload.status,
      paymentStatus: payload.paymentStatus,
    });
    return json(result);
  } catch (error) {
    if (error instanceof OrderValidationError) return failure(400, error.message, error.fields);
    console.error('Admin order update failed:', error instanceof Error ? error.message : error);
    return failure(503, 'That update could not be saved right now.');
  }
};
