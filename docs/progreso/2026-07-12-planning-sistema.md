# Sesión 2026-07-12 (parte 2) — Planning del Sistema Casa Ágora Admin

## Qué se hizo

- Se completó el registro del dominio `casaagora.com.co` en Cloudflare
- Se activó WHOIS Privacy
- Se configuró el correo `contacto@casaagora.com.co` con Zoho Mail Lite ($12/año)
- MX, SPF y DKIM configurados automáticamente vía DomainConnect
- Se exploró el proyecto Domov exhaustivamente para entender sus patrones (auth, RBAC, RLS, auditoría, dashboard, migraciones, storage)
- Se armó el plan detallado del sistema Casa Ágora Admin — guardado en `docs/setup/02-plan-sistema-admin.md`

## Decisiones tomadas en esta sesión

- **Nombre del sistema:** `casa-agora-admin`
- **Estructura:** un solo repo con módulos internos (cafetería, airbnb, coworking)
- **Stack:** clonado de Domov (Next.js 16 + Supabase + Vercel + Tailwind + shadcn/ui)
- **Cuenta por mesa:** abierta con múltiples pedidos hasta cerrar
- **Recetas de ingredientes:** no por ahora (solo productos finales)
- **Método de pago:** solo registrar (no procesar)
- **KDS:** pantalla en cocina + notificación al mesero
- **Cierre de caja:** obligatorio con arqueo
- **Impresión:** no por ahora (todo digital)

## Roles definidos

- **MVP:** Admin, Cajero, Mesero, Cocina
- **Sugeridos:** Supervisor, Barista, Runner, Host, Contador

## Módulos del MVP cafetería

1. Fundacional: auth, usuarios, perfiles, menú dinámico, auditoría con TTL
2. Cafetería: productos, categorías, mesas, zonas, pedidos, KDS, caja
3. Dashboard: métricas del día, reportes básicos
4. Deploy: `admin.casaagora.com.co` vía Vercel

## Pendiente para próxima sesión

- [ ] Este plan será ejecutado por otra IA (opencode) desde `docs/setup/02-plan-sistema-admin.md`
- [ ] Crear repo `casa-agora-admin` en GitHub
- [ ] Crear cuentas en Supabase y Vercel
- [ ] Ejecutar Fase 0 del plan (fundacional)

## Participantes

- Jhonattan Aponte (dev)
- Claude Code (asistente de planning)
