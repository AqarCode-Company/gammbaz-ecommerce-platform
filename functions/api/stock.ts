import type { PagesFunction } from '../_lib/pages.ts';
import { INITIAL_PRODUCTS } from '../../src/data/gammbazCatalog.ts';
import { json, getStore, type Env } from '../_lib/runtime.ts';
import { readStock } from '../_lib/orderService.ts';

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  try {
    const store = getStore(env);
    const stock = await readStock(store, INITIAL_PRODUCTS);
    return json({
      items: INITIAL_PRODUCTS.map((product) => ({
        productId: product.id,
        stock: stock.get(product.id) ?? product.stock,
      })),
    });
  } catch {
    return json({
      items: INITIAL_PRODUCTS.map((product) => ({ productId: product.id, stock: product.stock })),
      source: 'catalog-fallback',
    });
  }
};
