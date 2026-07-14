# 2026-07-13 — RBAC: Sidebar dinámico + middleware + auth context

## Qué se hizo

### Problema
El sidebar mostraba todos los items del menú sin importar el rol del usuario. La página "Perfiles" permitía configurar permisos en BD (`menu_permissions`), pero nada los leía para filtrar. Además, `proxy.ts` era código muerto (nunca importado).

### Solución

#### 1. proxy.ts activado como middleware
- Next.js 16 reconoce `proxy.ts` en `src/` como middleware (reemplaza `middleware.ts` que está deprecated)
- Ahora intercepta cada request y redirige a roles no autorizados según `ROLE_ROUTES`
- Roles y rutas permitidas: admin (todo), cajero (dashboard/pedidos/mesas), mesero (dashboard/pedidos/mesas), cocina (dashboard/cocina/productos)

#### 2. Auth context (`src/contexts/auth-context.tsx`)
- `AuthProvider` obtiene user + role + fullName desde Supabase una sola vez
- `useAuth()` hook disponible para cualquier componente
- Se subscribe a cambios de auth (`onAuthStateChange`)

#### 3. Header dinámico
- Antes: texto fijo "Panel de administración"
- Ahora: muestra "Nombre · rol" (ej: "Cocina Prueba · cocina")

#### 4. Sidebar dinámico desde BD
- Ya no usa array hardcodeado `NAV_ITEMS`
- Consulta `menu_items` (activos) + `menu_permissions` (can_view = true) para el rol del usuario
- Agrupa items por módulo con separador visual
- Mantiene badge de cocina con conteo de órdenes activas vía Realtime

#### 5. PermissionGate simplificado
- Usa `useAuth()` en vez de hacer su propio fetch a Supabase

### Comportamiento por rol
| Rol | Sidebar | Rutas bloqueadas |
|-----|---------|-----------------|
| admin | Todo | Ninguna |
| cocina | Dashboard, Cocina, Productos | Pedidos, Mesas, Usuarios, Perfiles, Roles, etc. |
| cajero | Dashboard, Pedidos, Mesas | Cocina, Usuarios, Perfiles, Roles, etc. |
| mesero | Dashboard, Pedidos, Mesas | Cocina, Usuarios, Perfiles, Roles, etc. |

## Archivos modificados
- `src/proxy.ts` — se mantiene igual, ahora es detectado como middleware por Next.js 16
- `src/contexts/auth-context.tsx` — **nuevo**: AuthProvider + useAuth
- `src/app/(admin)/layout.tsx` — envuelto con AuthProvider, header con nombre+rol
- `src/components/admin/sidebar.tsx` — rewrite completo: fetch dinámico desde BD
- `src/components/admin/permission-gate.tsx` — simplificado con useAuth

## Pendiente
- Verificar en iPad que los clics funcionen correctamente
- Si el admin configuró permisos en Perfiles, el sidebar ya respeta esos cambios sin deploy
