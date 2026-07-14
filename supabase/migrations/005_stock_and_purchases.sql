CREATE TABLE stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id),
  movement_type TEXT NOT NULL CHECK (movement_type IN (
    'purchase', 'sale', 'return', 'adjustment', 'waste', 'initial'
  )),
  quantity INT NOT NULL,
  stock_before INT NOT NULL,
  stock_after INT NOT NULL,
  unit_cost NUMERIC(12,2),
  reference_id UUID,
  reference_type TEXT,
  notes TEXT,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_stock_movements_product ON stock_movements(product_id, created_at DESC);
CREATE INDEX idx_stock_movements_type ON stock_movements(movement_type);

CREATE TABLE purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_name TEXT,
  invoice_number TEXT,
  total NUMERIC(12,2),
  notes TEXT,
  received_by UUID REFERENCES profiles(id),
  received_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE purchase_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id UUID NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  quantity INT NOT NULL CHECK (quantity > 0),
  unit_cost NUMERIC(12,2) NOT NULL,
  subtotal NUMERIC(12,2) NOT NULL
);

ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_all_stock_movements" ON stock_movements FOR ALL USING (is_admin());
CREATE POLICY "read_stock_movements" ON stock_movements FOR SELECT USING (true);
CREATE POLICY "admin_all_purchases" ON purchases FOR ALL USING (is_admin());
CREATE POLICY "admin_all_purchase_items" ON purchase_items FOR ALL USING (is_admin());

CREATE OR REPLACE FUNCTION handle_order_item_stock() RETURNS TRIGGER AS $$
DECLARE
  current_stock INT;
BEGIN
  SELECT stock INTO current_stock FROM products WHERE id = NEW.product_id;

  UPDATE products SET stock = stock - NEW.quantity WHERE id = NEW.product_id;

  INSERT INTO stock_movements (
    product_id, movement_type, quantity,
    stock_before, stock_after,
    reference_id, reference_type, created_by
  ) VALUES (
    NEW.product_id, 'sale', -NEW.quantity,
    current_stock, current_stock - NEW.quantity,
    NEW.id, 'order_item', auth.uid()
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION restore_order_stock() RETURNS TRIGGER AS $$
DECLARE
  item RECORD;
  current_stock INT;
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status != 'cancelled' THEN
    FOR item IN SELECT * FROM order_items WHERE order_id = NEW.id LOOP
      SELECT stock INTO current_stock FROM products WHERE id = item.product_id;

      UPDATE products SET stock = stock + item.quantity WHERE id = item.product_id;

      INSERT INTO stock_movements (
        product_id, movement_type, quantity,
        stock_before, stock_after,
        reference_id, reference_type, created_by, notes
      ) VALUES (
        item.product_id, 'return', item.quantity,
        current_stock, current_stock + item.quantity,
        item.id, 'order_item_cancelled', auth.uid(),
        'Orden cancelada: ' || COALESCE(NEW.cancelled_reason, 'sin motivo')
      );
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
