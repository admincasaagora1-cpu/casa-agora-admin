# Decisiones de Stack Tecnológico

> Este documento registra las decisiones técnicas tomadas y el razonamiento detrás de cada una.
> Actualizar cada vez que se tome una nueva decisión relevante.

---

## Estado: En evaluación

El stack web aún no está definido. Se está considerando el mismo stack del proyecto Domov (inmobiliaria del mismo desarrollador) como punto de partida.

---

## Referencia: Stack de Domov

El proyecto Domov (en `/Documents/Claude Code/Domov`) usa:

| Capa | Tecnología |
|---|---|
| Frontend | Next.js + React + TypeScript |
| Estilos | Tailwind CSS + shadcn/ui |
| Backend | Supabase (PostgreSQL + Auth + Storage) |
| Hosting | Vercel |
| Forms | React Hook Form + Zod |

### Ventajas de reusar este stack
- Jhonattan ya conoce el stack a fondo
- Supabase cubre base de datos, autenticación y almacenamiento de archivos
- Vercel es el hosting ideal para Next.js con CI/CD automático desde GitHub
- shadcn/ui provee componentes accesibles y personalizables

---

## Decisiones confirmadas

| Decisión | Elección | Fecha | Razón |
|---|---|---|---|
| Dominio | Cloudflare Registrar | 2026-07-12 | Precio at-cost, sin markup |
| Correos | Zoho Mail Free | 2026-07-12 | Gratis hasta 5 usuarios |
| Repositorio | GitHub | 2026-07-12 | Handoff entre desarrolladores |

## Decisiones pendientes

- [ ] Framework web (¿Next.js como Domov?)
- [ ] Base de datos (¿Supabase?)
- [ ] Hosting (¿Vercel?)
- [ ] Diseño / identidad visual de Casa Ágora
- [ ] Funcionalidades prioritarias del sitio
