# Plan: Sistema Casa Ágora Admin — Módulo Cafetería (MVP)

> Este plan está diseñado para ser ejecutado por un agente IA (opencode, Claude, Cursor, etc.).
> Contiene todo el contexto arquitectónico, decisiones tomadas, y pasos concretos.
> Referencia obligatoria: el proyecto Domov en `/Users/jhonattanapontenavarrete/Documents/Claude Code/Domov` (mismo stack, patrones probados).

---

## Contexto

**Casa Ágora** es un negocio en Colombia que combina cafetería, alojamiento tipo Airbnb y coworking. Este proyecto (`casa-agora-admin`) es el sistema unificado de gestión, arquitectado desde el inicio para soportar los 3 módulos, pero con foco inicial 100% en **cafetería** para ponerla en operación rápido.

El stack replica el de Domov (Next.js 16 + Supabase + Vercel + Tailwind + shadcn/ui) porque el patrón ya está probado, es seguro (RLS + Server Actions), y tiene auditoría, RBAC y encriptación funcionando.

### Decisiones tomadas
- **Repositorio:** Un solo proyecto con módulos internos (`/admin/cafeteria`, futuro `/admin/airbnb`, `/admin/coworking`)
- **Auth y usuarios:** solo admin crea usuarios, mismo patrón de Domov
- **Cuenta por mesa:** una mesa tiene una cuenta activa con múltiples pedidos hasta cerrar
- **Productos:** solo productos finales (sin recetas de ingredientes por ahora)
- **Pagos:** solo registrar método (efectivo, tarjeta, transferencia)
- **KDS:** pantalla dedicada en cocina + notificaciones al mesero
- **Cierre de caja:** obligatorio (apertura/cierre/arqueo por turno)
- **Impresión:** no por ahora, todo digital
- **Inventario:** stock por producto con descuento automático al vender, historial completo de movimientos, entradas por compras a proveedores, ajustes manuales con motivo, y foto de referencia por producto

---

## Roles y permisos

### Roles principales (MVP)

| Rol | Permisos |
|---|---|
| **Administrador** | Acceso total. Único que crea usuarios y perfiles. Configuración del sistema. |
| **Cajero** | Abre/cierra caja, cobra cuentas, genera cortes. Ve pedidos y mesas. |
| **Mesero** | Crea pedidos, ve pedidos en curso, cancela pedidos, marca como entregado. |
| **Cocina** | Ve pedidos pendientes (KDS), los marca como listos, ve inventario en lectura. |

### Roles sugeridos adicionales (para más adelante)

| Rol | Uso |
|---|---|
| **Supervisor** | Middle-ground entre admin y staff. Aprueba descuentos, cancelaciones, cierres |
| **Barista** | Similar a cocina pero enfocado en bebidas |
| **Runner** | Solo lleva pedidos a mesas (marca "entregado") |
| **Host/Recepción** | Recibe clientes, asigna mesas (cuando arranque Airbnb + Coworking será clave) |
| **Contador** | Solo lectura de reportes financieros y auditoría |

### Sistema de menú dinámico

El menú lateral se define en una **tabla de configuración** (no hardcoded) con:
- `menu_items` (id, label, route, icon, order, module)
- `menu_permissions` (menu_item_id, role, can_view, can_create, can_edit, can_delete)

Esto permite que el admin configure desde UI qué ve cada rol y qué acciones puede hacer, sin tocar código.

---

## Arquitectura

### Estructura del repositorio

```
casa-agora-admin/
├── CLAUDE.md                          ← Contexto para Claude Code
├── README.md
├── .env.example
├── package.json
├── next.config.ts
├── tsconfig.json
│
├── supabase/
│   └── migrations/                    ← Migraciones SQL numeradas
│       ├── 001_initial_schema.sql     (profiles, roles, RBAC helpers)
│       ├── 002_menu_config.sql        (menú dinámico + permisos)
│       ├── 003_audit_logs.sql         (auditoría con TTL)
│       ├── 004_cafeteria_products.sql (productos + categorías)
│       ├── 005_stock_and_purchases.sql (stock_movements, purchases, triggers)
│       ├── 006_cafeteria_tables.sql   (mesas + zonas)
│       ├── 007_cafeteria_orders.sql   (cuentas, pedidos, items)
│       ├── 008_cafeteria_cash.sql     (apertura/cierre de caja)
│       └── 009_notifications.sql      (para KDS + mesero)
│
├── src/
│   ├── app/
│   │   ├── (auth)/login/page.tsx
│   │   ├── (admin)/
│   │   │   ├── layout.tsx             ← Sidebar dinámico según rol
│   │   │   └── admin/
│   │   │       ├── dashboard/
│   │   │       ├── usuarios/          ← Admin crea usuarios
│   │   │       ├── perfiles/          ← Admin configura roles y permisos de menú
│   │   │       ├── auditoria/
│   │   │       ├── configuracion/     ← TTL auditoría, cierre de caja, etc.
│   │   │       └── cafeteria/
│   │   │           ├── productos/     ← CRUD productos con foto y categorías
│   │   │           ├── inventario/    ← Stock, movimientos, entradas, ajustes
│   │   │           ├── mesas/         ← CRUD mesas y zonas
│   │   │           ├── pedidos/       ← Mesero: nueva orden, ver activas
│   │   │           ├── cocina/        ← KDS: pantalla de cocina
│   │   │           └── caja/          ← Cajero: apertura, cobros, cierre
│   │   ├── layout.tsx
│   │   └── globals.css
│   │
│   ├── components/
│   │   ├── ui/                        ← shadcn primitives
│   │   ├── admin/
│   │   │   ├── sidebar.tsx            ← Sidebar que lee menu_config
│   │   │   └── permission-gate.tsx   ← Wrapper para ocultar acciones sin permiso
│   │   └── cafeteria/
│   │       ├── kds-order-card.tsx     ← Card de pedido en cocina
│   │       ├── table-grid.tsx         ← Grid de mesas con estado
│   │       ├── order-form.tsx         ← Formulario de nuevo pedido
│   │       └── cash-register.tsx      ← Apertura/cierre de caja
│   │
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts              ← Browser client
│   │   │   ├── server.ts              ← SSR con cookies HttpOnly
│   │   │   └── admin.ts               ← Service role
│   │   ├── actions/
│   │   │   ├── auth.ts                ← Login, logout
│   │   │   ├── users.ts               ← Admin crea/edita usuarios
│   │   │   ├── profiles.ts            ← Roles y permisos de menú
│   │   │   ├── products.ts            ← CRUD productos + upload foto + CSV import
│   │   │   ├── inventory.ts           ← Compras, ajustes, movimientos de stock
│   │   │   ├── tables.ts              ← CRUD mesas
│   │   │   ├── orders.ts              ← Crear pedido, actualizar estado
│   │   │   ├── cash.ts                ← Apertura/cierre caja
│   │   │   └── audit-cleanup.ts       ← Job de retención TTL
│   │   ├── audit.ts                   ← logAudit() + diffFields()
│   │   ├── permissions.ts             ← Helpers hasPermission(role, action)
│   │   └── utils.ts
│   │
│   ├── types/
│   │   └── database.ts                ← Types Supabase
│   │
│   └── proxy.ts                       ← Middleware: auth + role-based routing
│
└── docs/
    ├── setup/
    │   ├── 01-dominio-correos.md       (ya existe)
    │   ├── 02-plan-sistema-admin.md    ← Este archivo
    │   ├── 03-supabase-vercel.md       ← Guía crear cuentas
    │   └── 04-desarrollo-local.md
    ├── decisiones/
    │   └── stack-tecnologico.md
    └── progreso/
```

---

## Base de datos — Schema

### Módulo core (usuarios, roles, menú, auditoría)

```sql
-- profiles: perfil de usuario ligado a auth.users
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'mesero'
    CHECK (role IN ('admin', 'cajero', 'mesero', 'cocina', 'supervisor')),
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- menu_items: items configurables del sidebar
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

-- menu_permissions: qué rol puede hacer qué en cada item de menú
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

-- audit_logs con TTL configurable
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  user_email TEXT,
  action TEXT NOT NULL CHECK (action IN ('create', 'update', 'delete', 'login', 'logout')),
  entity TEXT NOT NULL,
  entity_id TEXT,
  entity_name TEXT,
  changes JSONB,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- system_config: configuración global (incl. TTL auditoría)
CREATE TABLE system_config (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- Ejemplos: audit_retention_days=90, business_name, timezone, currency
```

### Módulo cafetería

```sql
-- product_categories: bebidas, snacks, postres, etc
CREATE TABLE product_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  icon TEXT,
  display_order INT DEFAULT 0,
  active BOOLEAN DEFAULT true
);

-- products: menú de la cafetería
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES product_categories(id),
  sku TEXT UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(12,2) NOT NULL CHECK (price >= 0),
  image_url TEXT,
  stock INT DEFAULT 0,
  stock_alert_threshold INT DEFAULT 5,
  available BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- zones: interior, terraza, barra, etc
CREATE TABLE zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  display_order INT DEFAULT 0
);

-- tables: mesas del negocio
CREATE TABLE tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id UUID REFERENCES zones(id),
  number TEXT NOT NULL,               -- "M1", "T-Barra", etc
  capacity INT NOT NULL DEFAULT 4,
  status TEXT NOT NULL DEFAULT 'free' CHECK (status IN ('free', 'occupied', 'reserved')),
  active BOOLEAN DEFAULT true,
  UNIQUE(zone_id, number)
);

-- tabs: cuenta abierta de una mesa (agrupa múltiples orders)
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

-- orders: cada ronda de pedido de una tab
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

-- order_items: productos en cada orden
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  quantity INT NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12,2) NOT NULL,
  subtotal NUMERIC(12,2) NOT NULL,
  notes TEXT
);

-- stock_movements: historial de movimientos de inventario
CREATE TABLE stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id),
  movement_type TEXT NOT NULL CHECK (movement_type IN (
    'purchase',       -- entrada por compra a proveedor
    'sale',           -- salida por venta (auto desde order_items)
    'return',         -- devolución de venta (auto al cancelar order)
    'adjustment',     -- ajuste manual del admin
    'waste',          -- merma / dañado
    'initial'         -- carga inicial de inventario
  )),
  quantity INT NOT NULL,               -- positivo=entrada, negativo=salida
  stock_before INT NOT NULL,
  stock_after INT NOT NULL,
  unit_cost NUMERIC(12,2),             -- costo unitario (para compras)
  reference_id UUID,                    -- FK a order_item, purchase, etc
  reference_type TEXT,                  -- 'order_item', 'purchase', 'manual'
  notes TEXT,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_stock_movements_product ON stock_movements(product_id, created_at DESC);

-- purchases: entradas de mercancía (opcional para tracking de proveedores)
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

-- cash_registers: apertura/cierre de caja
CREATE TABLE cash_registers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opened_by UUID NOT NULL REFERENCES profiles(id),
  opened_at TIMESTAMPTZ DEFAULT NOW(),
  opening_amount NUMERIC(12,2) NOT NULL,
  closed_by UUID REFERENCES profiles(id),
  closed_at TIMESTAMPTZ,
  closing_amount NUMERIC(12,2),
  expected_amount NUMERIC(12,2),      -- calculado por sistema
  difference NUMERIC(12,2),           -- closing_amount - expected_amount
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  notes TEXT
);

-- notifications: KDS y alertas al mesero
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID REFERENCES profiles(id),
  recipient_role TEXT,                -- 'cocina', 'mesero', 'cajero'
  type TEXT NOT NULL,                 -- 'order_ready', 'new_order', 'low_stock'
  payload JSONB,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Triggers de stock automático

```sql
-- Al insertar order_item → descuenta stock + registra movimiento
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

CREATE TRIGGER on_order_item_insert
  AFTER INSERT ON order_items
  FOR EACH ROW EXECUTE FUNCTION handle_order_item_stock();

-- Al cancelar orden → devuelve stock de cada item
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

CREATE TRIGGER on_order_cancelled
  AFTER UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION restore_order_stock();
```

### RLS y helpers SQL

```sql
-- Helper: chequear rol
CREATE OR REPLACE FUNCTION current_role() RETURNS TEXT AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION is_admin() RETURNS BOOLEAN AS $$
  SELECT current_role() = 'admin';
$$ LANGUAGE sql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION has_role(target_role TEXT) RETURNS BOOLEAN AS $$
  SELECT current_role() = target_role OR current_role() = 'admin';
$$ LANGUAGE sql SECURITY DEFINER;

-- Trigger: crear profile al registrarse
CREATE OR REPLACE FUNCTION handle_new_user() RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, role) VALUES (NEW.id, 'mesero');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- RLS ejemplo: audit_logs solo admin
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_reads_audit" ON audit_logs FOR SELECT USING (is_admin());

-- Job cron para limpieza de audit_logs según TTL
-- Se ejecuta con pg_cron o desde Vercel Cron
```

---

## Fases de implementación

### Fase 0 — Fundacional (Semana 1)

**Objetivo:** proyecto arrancado, autenticación funcionando, sistema de roles y menú dinámico.

1. **Setup del proyecto Next.js 16**
   - `npx create-next-app@latest casa-agora-admin` con TypeScript, Tailwind, App Router
   - Instalar shadcn/ui (base-nova)
   - Configurar `@/*` en tsconfig

2. **Setup Supabase**
   - Crear proyecto en supabase.com
   - Configurar clientes (`client.ts`, `server.ts`, `admin.ts`)
   - Aplicar migración 001 (profiles + RBAC helpers)
   - Configurar Auth: email/password, no signups públicos

3. **Auth y layout**
   - `/login` page
   - Middleware `proxy.ts` que:
     - Verifica sesión
     - Lee `role` de profile
     - Redirige a `/admin/dashboard` o rechaza según ruta
   - Layout admin con Sidebar dinámico
   - Componente `<PermissionGate>` para ocultar acciones sin permiso

4. **Módulo Usuarios**
   - `/admin/usuarios` — lista, crear (con email + password temporal encriptado), editar, desactivar
   - Solo admin accede
   - Server Actions con validación y logging de auditoría
   - Reusar patrón `sendTenantAccessOnboarding()` de Domov

5. **Módulo Perfiles y Menú dinámico**
   - `/admin/perfiles` — configurar qué rol accede a qué menú y con qué acciones
   - Sidebar se construye dinámicamente leyendo `menu_items` + `menu_permissions`
   - Seed inicial de menu_items para módulos core y cafetería

6. **Auditoría base**
   - Tabla `audit_logs` con función `logAudit()` + `diffFields()`
   - Página `/admin/auditoria` con filtros y export CSV
   - Config `audit_retention_days` en system_config
   - Cron de Vercel para limpiar registros > TTL

### Fase 1 — Cafetería MVP (Semanas 2-3)

**Objetivo:** cafetería 100% operativa: gestionar menú, mesas, tomar pedidos, cocina ve pedidos, cajero cobra.

1. **Productos y categorías**
   - `/admin/cafeteria/productos`
   - CRUD con **foto del producto** (upload a Supabase Storage bucket público `product-images`, redimensiona a 800x800 y muestra thumbnail)
   - Campos: nombre, categoría, precio, descripción, foto, SKU, stock inicial, umbral de alerta
   - Filtros por categoría y disponibilidad
   - **Toggle** de disponibilidad rápida (útil cuando se acaba un producto momentáneamente)

2. **Inventario y movimientos de stock** ⭐ (submódulo importante)
   - `/admin/cafeteria/inventario` — vista principal con:
     - Tabla de productos con stock actual, umbral, estado (OK / bajo / agotado)
     - Badge rojo en sidebar cuando hay productos por debajo del umbral
     - Filtro rápido: "Solo productos por reponer"
   - `/admin/cafeteria/inventario/movimientos` — historial completo de stock_movements con filtros por producto, tipo, fecha
   - `/admin/cafeteria/inventario/entradas` — registrar compras a proveedores:
     - Formulario con proveedor, factura, productos (agregar varias líneas con cantidad y costo unitario)
     - Al guardar: crea `purchase` + `purchase_items` + inserta `stock_movements` tipo `purchase`
     - Actualiza stock automáticamente
   - `/admin/cafeteria/inventario/ajustes` — ajustes manuales (mermas, correcciones):
     - Seleccionar producto, cantidad (+/-), tipo (`waste`, `adjustment`), motivo obligatorio
     - Queda auditado en `audit_logs` y `stock_movements`
   - **Descuento automático:** al vender (crear order_item) el trigger SQL descuenta stock. Al cancelar orden, lo devuelve.
   - **Carga masiva por CSV** — botón "Importar CSV" en `/admin/cafeteria/productos` para cargar catálogo inicial (nombre, precio, stock, categoría, sku)

3. **Zonas y mesas**
   - `/admin/cafeteria/mesas`
   - CRUD de zonas (interior, terraza, etc)
   - CRUD de mesas con número, capacidad, zona
   - Vista grid de estado en tiempo real (libre/ocupada)

4. **Toma de pedidos (Mesero)**
   - `/admin/cafeteria/pedidos`
   - Vista de grid de mesas → click mesa → abre tab si está libre
   - En tab abierta: agregar productos, ver historial de pedidos de esa tab
   - Cada "ronda" es una nueva `order` con múltiples `order_items`
   - Ver todas las tabs activas
   - Cancelar pedido (con motivo) → stock se devuelve automáticamente vía trigger
   - **Bloqueo de venta si no hay stock:** si un producto está en 0, no permite agregarlo al pedido

5. **KDS Cocina**
   - `/admin/cafeteria/cocina`
   - Pantalla dedicada con cards de órdenes pendientes ordenadas por antigüedad
   - Cada card muestra: mesa, productos, notas, tiempo transcurrido
   - Botones: "En preparación" → "Listo"
   - Al marcar "Listo": insertar en `notifications` para el mesero
   - Vista de stock/inventario (solo lectura)
   - Realtime con Supabase Realtime channels

6. **Notificaciones al Mesero**
   - Toast + badge en sidebar cuando su pedido está listo
   - Realtime subscription a `notifications` filtrado por `recipient_id = current_user`
   - Sonido opcional

7. **Cierre de cuenta (Cajero)**
   - Desde vista de mesa/tab: botón "Cerrar cuenta"
   - Modal con total, selección de método de pago, notas
   - Cierra tab, libera mesa, registra en auditoría
   - Genera resumen (pantalla) para el cliente

8. **Caja diaria**
   - `/admin/cafeteria/caja`
   - Cajero: abre caja con monto inicial → status "abierta"
   - Durante turno: se van sumando ventas al `expected_amount`
   - Al cerrar: cajero cuenta efectivo real → sistema muestra diferencia
   - Historial de aperturas/cierres con arqueo

### Fase 2 — Refinamientos y Dashboard (Semana 4)

1. **Dashboard principal**
   - Métricas del día: ventas, pedidos, ticket promedio, top productos
   - Estado actual: mesas ocupadas, pedidos en cocina, caja abierta
   - Alertas: stock bajo, pedidos con >X minutos sin atender

2. **Reportes**
   - Ventas por rango de fechas
   - Productos más vendidos
   - Rendimiento por mesero
   - Cortes de caja históricos

3. **Configuración avanzada**
   - `/admin/configuracion`: TTL auditoría, moneda, timezone, nombre negocio, logo
   - Perfilar el frontend con el branding de Casa Ágora

### Fase 3 — Deploy en producción

1. Crear proyecto en Vercel conectado al repo GitHub
2. Configurar variables de entorno (Supabase URL, keys, encryption key)
3. Configurar dominio: `admin.casaagora.com.co` en Cloudflare DNS → CNAME a Vercel
4. Deploy inicial + smoke test
5. Setup cron de Vercel para limpieza de auditoría

### Fase 4 — Preparación para módulos futuros

- Airbnb: reservas, huéspedes, habitaciones, calendario, check-in/check-out
- Coworking: membresías, reservas de espacios, control de acceso
- La arquitectura base (auth, roles, menú dinámico, auditoría) ya soporta esto sin cambios

---

## Guía para crear cuentas y desplegar

### 1. Cuenta Supabase (gratis)

1. Ir a https://supabase.com → Sign up con GitHub
2. Crear organización "Casa Ágora"
3. New Project:
   - Name: `casa-agora-admin-prod`
   - Region: `us-east-1` (más cercana a Colombia con free tier)
   - Database Password: generar seguro y guardar en 1Password
4. Copiar:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - anon key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - service_role key → `SUPABASE_SERVICE_ROLE_KEY` (secreto)
5. En Settings → Auth:
   - Disable "Enable email signups" (usuarios solo desde admin)
   - Configure Site URL

### 2. Cuenta Vercel (gratis)

1. Ir a https://vercel.com → Sign up con GitHub
2. Import Git Repository → seleccionar `casa-agora-admin`
3. Framework: Next.js (auto-detectado)
4. Environment Variables → pegar las de Supabase + `PASSWORD_ENCRYPTION_KEY` (generar con `openssl rand -hex 32`)
5. Deploy

### 3. Subir código a GitHub

1. Crear repo `casa-agora-admin` en github.com (privado)
2. En local:
   ```bash
   git remote add origin git@github.com:USER/casa-agora-admin.git
   git push -u origin main
   ```

### 4. Conectar dominio en Cloudflare

1. En Vercel: Project → Settings → Domains → add `admin.casaagora.com.co`
2. Vercel muestra un CNAME
3. En Cloudflare DNS: agregar CNAME `admin` → `cname.vercel-dns.com`
4. Vercel emite certificado SSL automáticamente

---

## Módulos e ideas adicionales sugeridas

Para más adelante, cosas que agregarían mucho valor a una cafetería:

- **Combos y promociones** (2x1, happy hour, combo desayuno)
- **Descuentos y cortesías** con motivos y auditoría
- **Programa de fidelización** (cliente frecuente = descuentos)
- **Gestión de propinas** por mesero
- **Turnos y horarios** del staff (control de presencia)
- **Costos y márgenes** (costo de venta vs precio) → cuando se agreguen recetas
- **Proveedores e inventario de insumos** (fase 2 de inventario)
- **Reservas de mesa** (para eventos)
- **Menú digital con QR** para que el cliente vea el menú desde su celular
- **Pedidos para llevar / delivery** (con integración a Rappi/DiDi en el futuro)
- **Multi-sucursal** (si abren otra Casa Ágora)

---

## Verificación end-to-end

Cuando el MVP esté listo:

- [ ] `pnpm dev` corre local sin errores
- [ ] Admin crea un usuario con rol "mesero" y puede login con ese usuario
- [ ] Admin configura permisos de menú y el mesero solo ve lo permitido
- [ ] Admin crea producto con foto (upload a Supabase Storage) y stock inicial de 10
- [ ] Admin importa CSV con 20 productos y aparecen todos con su stock
- [ ] Mesero abre una mesa, toma un pedido con 2 productos → stock baja de 10 a 8 automáticamente
- [ ] Producto agotado (stock=0) no se puede agregar a un pedido
- [ ] Al cancelar orden, stock se devuelve automáticamente (verificar en `stock_movements`)
- [ ] Admin registra entrada de compra: 50 unidades a $2000 c/u → stock sube y queda registrado
- [ ] Producto bajo umbral muestra badge rojo en sidebar
- [ ] Historial de movimientos muestra: sale, return, purchase, adjustment con motivos
- [ ] En cocina, el pedido aparece en el KDS en <2 segundos (Realtime)
- [ ] Cocina marca como listo → mesero recibe notificación
- [ ] Mesero marca como entregado → agrega otro pedido a la misma cuenta
- [ ] Cajero cierra la cuenta con método "tarjeta"
- [ ] Cajero abre caja al inicio, cobra 3 cuentas, cierra caja → arqueo cuadra
- [ ] Auditoría muestra todas las acciones con diff
- [ ] Después de 90 días, registros de auditoría se limpian automáticamente
- [ ] Deploy en Vercel funcionando en `admin.casaagora.com.co`
- [ ] Tests manuales en móvil y desktop

---

## Archivos críticos a modificar/crear

- `supabase/migrations/001-009_*.sql` — todas las migraciones
- `src/proxy.ts` — middleware auth + role-based
- `src/lib/supabase/*.ts` — 3 clientes
- `src/lib/actions/users.ts` — patrón reusado de `onboarding.ts` de Domov
- `src/lib/actions/inventory.ts` — compras, ajustes, movimientos
- `src/lib/actions/products.ts` — CRUD con upload de foto y CSV import
- `src/lib/audit.ts` — reusa de Domov `/src/lib/audit.ts`
- `src/lib/crypto.ts` — reusa de Domov
- `src/components/admin/sidebar.tsx` — versión dinámica (lee de menu_items) con badge de alertas
- `src/app/(admin)/admin/cafeteria/pedidos/` — flujo core del negocio (con bloqueo por stock)
- `src/app/(admin)/admin/cafeteria/cocina/` — KDS con Supabase Realtime
- `src/app/(admin)/admin/cafeteria/inventario/` — stock, movimientos, entradas, ajustes

## Referencias del proyecto Domov

Patrones a copiar/adaptar de `/Users/jhonattanapontenavarrete/Documents/Claude Code/Domov`:

- `src/proxy.ts` — middleware auth
- `src/lib/supabase/{client,server,admin}.ts` — clientes
- `src/lib/audit.ts` — sistema de auditoría
- `src/lib/crypto.ts` — encriptación AES-256
- `src/lib/actions/onboarding.ts` — crear usuarios con password temporal
- `src/app/(admin)/layout.tsx` — layout admin
- `src/components/sidebar.tsx` — sidebar (adaptar a dinámico)
- `supabase/migrations/001_initial_schema.sql` — patrón de RLS, helpers, triggers
- `supabase/migrations/002_audit_logs.sql` — schema de auditoría

---

## Notas para la IA ejecutora

- Este plan asume el stack de Domov como fuente de verdad para patrones
- Antes de escribir código nuevo, revisar el equivalente en Domov y adaptarlo
- Todas las Server Actions deben registrar en `audit_logs` (crear/editar/eliminar)
- RLS obligatorio en todas las tablas nuevas
- Preservar el patrón de 3 clientes Supabase (client, server, admin)
- Preservar la separación `(admin)`, `(auth)` y futuros `(owner)`, `(guest)` como grupos de rutas
- Actualizar `CLAUDE.md` del proyecto con cada avance mayor
- Los triggers de stock en `005_stock_and_purchases.sql` son críticos — no eliminar ni reemplazar por lógica en aplicación (la BD es la fuente de verdad del stock)
- El bucket `product-images` debe ser público (READ) pero solo admin puede escribir
