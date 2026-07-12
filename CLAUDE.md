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
- [ ] Registrar dominio `casaagora.com` en Cloudflare Registrar (~$9.77 USD/año)
- [ ] Configurar correos corporativos con Zoho Mail Free (hasta 5 cuentas)
- [ ] Verificar MX, SPF y DKIM en Cloudflare DNS

### Proyecto web
- [ ] Definir stack tecnológico
- [ ] Scaffolding inicial
- [ ] Diseño y UI

## Decisiones tomadas

| Decisión | Elección | Razón |
|---|---|---|
| Dominio | Cloudflare Registrar | Precio at-cost sin markup, sin sorpresas en renovación |
| Correos | Zoho Mail Free | Gratis hasta 5 usuarios con dominio propio |
| Repo | GitHub | Para que la dueña pueda clonar y continuar desde su computador |

## Cómo retomar el trabajo

1. Leer este archivo completo
2. Revisar el estado actual (checkboxes arriba)
3. Leer el log más reciente en `docs/progreso/`
4. Continuar desde donde se dejó

## Archivos clave

- `docs/setup/01-dominio-correos.md` — Paso a paso para registrar dominio y configurar Zoho Mail
- `docs/decisiones/stack-tecnologico.md` — Decisiones de tecnología
- `docs/progreso/` — Log cronológico de sesiones de trabajo
