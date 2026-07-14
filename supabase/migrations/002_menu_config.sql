CREATE TABLE menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT NOT NULL,
  route TEXT NOT NULL,
  icon TEXT,
  parent_id UUID REFERENCES menu_items(id),
  module TEXT NOT NULL CHECK (module IN ('core', 'cafeteria', 'airbnb', 'coworking')),
  display_order INT DEFAULT 0,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE menu_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_item_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  can_view BOOLEAN DEFAULT true,
  can_create BOOLEAN DEFAULT false,
  can_edit BOOLEAN DEFAULT false,
  can_delete BOOLEAN DEFAULT false,
  UNIQUE(menu_item_id, role)
);

ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "all_read_menu_items" ON menu_items FOR SELECT USING (true);
CREATE POLICY "admin_all_menu_items" ON menu_items FOR ALL USING (is_admin());
CREATE POLICY "all_read_menu_permissions" ON menu_permissions FOR SELECT USING (true);
CREATE POLICY "admin_all_menu_permissions" ON menu_permissions FOR ALL USING (is_admin());

INSERT INTO menu_items (label, route, icon, module, display_order) VALUES
  ('Dashboard', '/admin/dashboard', 'dashboard', 'core', 1),
  ('Usuarios', '/admin/usuarios', 'users', 'core', 2),
  ('Perfiles', '/admin/perfiles', 'shield', 'core', 3),
  ('Auditoría', '/admin/auditoria', 'clock', 'core', 4),
  ('Configuración', '/admin/configuracion', 'settings', 'core', 5),
  ('Pedidos', '/admin/cafeteria/pedidos', 'clipboard-list', 'cafeteria', 10),
  ('Cocina (KDS)', '/admin/cafeteria/cocina', 'chef-hat', 'cafeteria', 11),
  ('Caja', '/admin/cafeteria/caja', 'dollar-sign', 'cafeteria', 12),
  ('Productos', '/admin/cafeteria/productos', 'package', 'cafeteria', 13),
  ('Inventario', '/admin/cafeteria/inventario', 'boxes', 'cafeteria', 14),
  ('Mesas', '/admin/cafeteria/mesas', 'layout-grid', 'cafeteria', 15);

INSERT INTO menu_permissions (menu_item_id, role, can_view, can_create, can_edit, can_delete)
SELECT id, 'admin', true, true, true, true FROM menu_items;

INSERT INTO menu_permissions (menu_item_id, role, can_view)
SELECT id, 'cajero', true FROM menu_items WHERE module IN ('core') AND route IN ('/admin/dashboard')
UNION ALL
SELECT id, 'cajero', true FROM menu_items WHERE module IN ('cafeteria') AND route IN (
  '/admin/cafeteria/pedidos', '/admin/cafeteria/caja', '/admin/cafeteria/mesas'
);

INSERT INTO menu_permissions (menu_item_id, role, can_view)
SELECT id, 'mesero', true FROM menu_items WHERE module IN ('core') AND route IN ('/admin/dashboard')
UNION ALL
SELECT id, 'mesero', true FROM menu_items WHERE module IN ('cafeteria') AND route IN (
  '/admin/cafeteria/pedidos', '/admin/cafeteria/mesas'
);

INSERT INTO menu_permissions (menu_item_id, role, can_view)
SELECT id, 'cocina', true FROM menu_items WHERE module IN ('cafeteria') AND route IN (
  '/admin/cafeteria/cocina', '/admin/cafeteria/inventario'
);
