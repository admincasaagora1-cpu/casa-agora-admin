CREATE TABLE tabs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_id UUID NOT NULL REFERENCES tables(id),
  opened_by UUID REFERENCES profiles(id),
  opened_at TIMESTAMPTZ DEFAULT NOW(),
  closed_at TIMESTAMPTZ,
  closed_by UUID REFERENCES profiles(id),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'paid', 'cancelled')),
  total NUMERIC(12,2) DEFAULT 0,
  payment_method TEXT CHECK (payment_method IN ('cash', 'card', 'transfer', 'mixed')),
  notes TEXT
);

CREATE INDEX idx_tabs_table_status ON tabs(table_id, status);
CREATE INDEX idx_tabs_status ON tabs(status);

CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tab_id UUID NOT NULL REFERENCES tabs(id) ON DELETE CASCADE,
  waiter_id UUID REFERENCES profiles(id),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_kitchen', 'ready', 'delivered', 'cancelled')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  ready_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  cancelled_reason TEXT
);

CREATE INDEX idx_orders_tab ON orders(tab_id);
CREATE INDEX idx_orders_status ON orders(status);

CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  quantity INT NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12,2) NOT NULL,
  subtotal NUMERIC(12,2) NOT NULL,
  notes TEXT
);

CREATE INDEX idx_order_items_order ON order_items(order_id);

CREATE TRIGGER on_order_item_insert
  AFTER INSERT ON order_items
  FOR EACH ROW EXECUTE FUNCTION handle_order_item_stock();

CREATE TRIGGER on_order_cancelled
  AFTER UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION restore_order_stock();

ALTER TABLE tabs ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "all_read_tabs" ON tabs FOR SELECT USING (true);
CREATE POLICY "admin_all_tabs" ON tabs FOR ALL USING (is_admin());
CREATE POLICY "staff_insert_tabs" ON tabs FOR INSERT WITH CHECK (has_role('mesero'));
CREATE POLICY "cajero_update_tabs" ON tabs FOR UPDATE USING (has_role('cajero'));

CREATE POLICY "all_read_orders" ON orders FOR SELECT USING (true);
CREATE POLICY "staff_insert_orders" ON orders FOR INSERT WITH CHECK (has_role('mesero'));
CREATE POLICY "admin_all_orders" ON orders FOR ALL USING (is_admin());
CREATE POLICY "cocina_update_orders" ON orders FOR UPDATE USING (has_role('cocina'));

CREATE POLICY "all_read_order_items" ON order_items FOR SELECT USING (true);
CREATE POLICY "staff_insert_order_items" ON order_items FOR INSERT WITH CHECK (has_role('mesero'));
CREATE POLICY "admin_all_order_items" ON order_items FOR ALL USING (is_admin());
