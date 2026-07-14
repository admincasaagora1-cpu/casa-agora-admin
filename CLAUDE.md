# Casa Ágora — Contexto para Claude

## Qué es este proyecto

**Casa Ágora** es una plataforma web para un espacio multifuncional en Colombia que combina:
- Cafetería
- Vivienda (habitaciones / alojamiento)
- Coworking

El objetivo es tener un sitio web profesional con identidad digital completa (dominio, correos corporativos, reservas, etc.).

## Quién está detrás

- **Dueña del proyecto:** hermana de Jhonattan (quien configuró este repo)
- **Dev inicial:** Jhonattan Aponte — ing.jonathan.aponte@gmail.com
- **Referencia de stack:** ver proyecto Domov en `/Users/jhonattanapontenavarrete/Documents/Claude Code/Domov` (inmobiliaria, mismo stack)

## Estado actual (julio 2026)

### Identidad digital
- [x] Dominio `casaagora.com.co` registrado en Cloudflare Registrar
- [x] WHOIS Privacy activado
- [x] Correo corporativo `contacto@casaagora.com.co` con Zoho Mail Lite ($12/año)
- [x] MX, SPF y DKIM configurados automáticamente

### Sistema Casa Ágora Admin
- [x] Plan detallado creado en `docs/setup/02-plan-sistema-admin.md`
- [x] Fase 0: setup Next.js + Supabase + auth + roles + menú dinámico
- [x] Fase 1: módulo cafetería (productos, mesas, pedidos, KDS, caja)
- [x] Fase 2: dashboard y reportes
- [x] Fase 3: deploy en `admin.casaagora.com.co`
- [x] RBAC funcional: middleware + sidebar dinámico + auth context (13 Jul 2026)
- [ ] Futuros módulos: Airbnb, Coworking
- [ ] Verificar touch events en iPad para roles no-admin

## Decisiones tomadas

| Decisión | Elección | Razón |
|---|---|---|
| Dominio | Cloudflare Registrar (casaagora.com.co) | Precio at-cost, TLD colombiano |
| Correos | Zoho Mail Lite ($12/año) | Inbox real profesional, app móvil |
| Repo | GitHub | Handoff entre desarrolladores |
| Stack sistema | Next.js 16 + Supabase + Vercel (mismo que Domov) | Patrón probado, reusable |
| Arquitectura | Monoproyecto con módulos internos | Cafetería + Airbnb + Coworking en un solo repo |
| Nombre sistema | `casa-agora-admin` | Panel administrativo unificado |

## Cómo retomar el trabajo

1. Leer este archivo completo
2. Revisar el estado actual (checkboxes arriba)
3. Leer el log más reciente en `docs/progreso/`
4. Continuar desde donde se dejó

## Archivos clave

- `docs/setup/01-dominio-correos.md` — Paso a paso para registrar dominio y configurar Zoho Mail (completado)
- `docs/setup/02-plan-sistema-admin.md` — **Plan detallado para ejecutar el sistema Casa Ágora Admin** (módulo cafetería primero)
- `docs/decisiones/stack-tecnologico.md` — Decisiones de tecnología
- `docs/progreso/` — Log cronológico de sesiones de trabajo
- `src/proxy.ts` — Middleware RBAC (Next.js 16 lo detecta automáticamente)
- `src/contexts/auth-context.tsx` — AuthProvider + useAuth (user, role, fullName)
- `src/components/admin/sidebar.tsx` — Sidebar dinámico desde menu_items + menu_permissions
- `src/components/admin/permission-gate.tsx` — Wrapper de UI que filtra por rol
