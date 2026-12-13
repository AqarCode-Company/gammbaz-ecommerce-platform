-- Cloudflare D1 schema for the GAMMBAZ cash-on-delivery order backend.
-- Apply with: wrangler d1 execute gammbaz-orders --remote --file=./schema.sql

CREATE TABLE IF NOT EXISTS inventory (
  product_id TEXT PRIMARY KEY,
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  order_number TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_email_norm TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_phone_norm TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  notes TEXT,
  payment_method TEXT NOT NULL DEFAULT 'cod',
  payment_status TEXT NOT NULL DEFAULT 'pending',
  status TEXT NOT NULL DEFAULT 'pending',
  subtotal_egp INTEGER NOT NULL,
  discount_egp INTEGER NOT NULL DEFAULT 0,
  shipping_fee_egp INTEGER NOT NULL,
  total_egp INTEGER NOT NULL,
  coupon_code TEXT,
  item_count INTEGER NOT NULL,
  restocked INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS order_items (
  order_number TEXT NOT NULL,
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  sku TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_egp INTEGER NOT NULL,
  PRIMARY KEY (order_number, product_id)
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status, created_at DESC);

-- A stock level can never go negative: any decrement that would cross zero aborts
-- the whole D1 batch, which rolls the transaction back.
CREATE TRIGGER IF NOT EXISTS guard_inventory_non_negative
BEFORE UPDATE ON inventory
WHEN NEW.stock < 0
BEGIN
  SELECT RAISE(ABORT, 'insufficient_stock');
END;
