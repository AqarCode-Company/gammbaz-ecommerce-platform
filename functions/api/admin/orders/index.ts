import type { PagesFunction } from '../../../_lib/pages.ts';
import { isOrderStatus, listOrders } from '../../../_lib/orderStoreD1.ts';
import { failure, getDb, json, requireAdmin, type Env } from '../../../_lib/runtime.ts';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const db = getDb(env);
    const admin = await requireAdmin(request, env);
    if (admin instanceof Response) return admin;

    const statusParam = new URL(request.url).searchParams.get('status');
    const status = isOrderStatus(statusParam) ? statusParam : undefined;
    const orders = await listOrders({ db, status });
    return json({ orders, viewer: admin.email ?? admin.uid });
  } catch (error) {
    console.error('Admin order list failed:', error instanceof Error ? error.message : error);
    return failure(503, 'Orders could not be loaded right now.');
  }
};
