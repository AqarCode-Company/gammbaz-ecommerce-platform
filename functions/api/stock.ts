import type { PagesFunction } from '../_lib/pages.ts';
import { INITIAL_PRODUCTS } from '../../src/data/gammbazCatalog.ts';
import { json, getDb, type Env } from '../_lib/runtime.ts';
import { readStock } from '../_lib/orderStoreD1.ts';

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  try {
    const db = getDb(env);
    const stock = await readStock(db, INITIAL_PRODUCTS);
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
