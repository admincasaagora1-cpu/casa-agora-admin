CREATE TABLE roles (
  name TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  description TEXT
);

INSERT INTO roles (name, label, description) VALUES
  ('admin', 'Administrador', 'Acceso total al sistema'),
  ('cajero', 'Cajero', 'Gestión de caja y cobros'),
  ('mesero', 'Mesero', 'Toma de pedidos y atención al cliente'),
  ('cocina', 'Cocina', 'Preparación de pedidos e inventario');

ALTER TABLE profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check,
  ALTER COLUMN role SET DEFAULT 'mesero',
  ADD FOREIGN KEY (role) REFERENCES roles(name);

ALTER TABLE menu_permissions
  ADD FOREIGN KEY (role) REFERENCES roles(name);
