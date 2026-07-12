# Setup 01 — Dominio y Correos Corporativos

## Decisión tomada

**Opción elegida:** Cloudflare Registrar + Zoho Mail Free
**Costo:** ~$9.77 USD/año (solo el dominio — el correo es gratis)

### Por qué esta combinación
- Cloudflare cobra el precio at-cost del dominio, sin markup, igual en renovación
- Zoho Mail Free permite hasta 5 cuentas con dominio propio, sin costo permanente
- Suficiente para 1-3 personas al arrancar

---

## Paso 1 — Registrar el dominio en Cloudflare

1. Crear cuenta en https://cloudflare.com (si no tiene una)
2. En el dashboard, ir a **Domain Registration → Register Domains**
3. Buscar `casaagora.com`
4. Proceder al pago (~$9.77 USD con tarjeta de crédito/débito internacional)
5. Activar **WHOIS Privacy** durante el registro (gratis — protege datos personales)
6. El dominio queda con los nameservers de Cloudflare automáticamente

### Si casaagora.com no está disponible
- `casaagora.co` — TLD colombiano, ~$25/año
- `casa-agora.com` — con guion, ~$9.77/año
- `casaagoracoworking.com` — más descriptivo, ~$9.77/año

---

## Paso 2 — Crear cuenta Zoho Mail y conectar el dominio

1. Ir a https://zoho.com/mail → **Sign Up for Free**
2. Elegir plan **Free** (5 usuarios, 5 GB/usuario)
3. Seleccionar **"Business Email"** (no la opción personal)
4. Ingresar `casaagora.com` como dominio a usar
5. Zoho pedirá verificar la propiedad del dominio → elegir método **DNS TXT record**

---

## Paso 3 — Verificar el dominio en Cloudflare

Zoho entrega un registro TXT de verificación. Agregarlo en Cloudflare:

1. En Cloudflare dashboard → seleccionar `casaagora.com` → **DNS → Records**
2. Agregar registro:
   - **Type:** TXT
   - **Name:** `@`
   - **Content:** el código que entrega Zoho (ej: `zoho-verification=abc123...`)
   - **TTL:** Auto
3. Volver a Zoho y hacer clic en **Verify**

> La propagación DNS puede tardar entre 5 y 30 minutos.

---

## Paso 4 — Configurar registros MX (para recibir correos)

En Cloudflare → DNS → Records, agregar los 3 registros MX:

| Type | Name | Mail server | Priority | TTL |
|---|---|---|---|---|
| MX | @ | mx.zoho.com | 10 | Auto |
| MX | @ | mx2.zoho.com | 20 | Auto |
| MX | @ | mx3.zoho.com | 50 | Auto |

---

## Paso 5 — Configurar SPF (evitar que los correos caigan en spam)

Agregar registro TXT en Cloudflare:

- **Type:** TXT
- **Name:** `@`
- **Content:** `v=spf1 include:zoho.com ~all`

---

## Paso 6 — Configurar DKIM (autenticidad del remitente)

1. En Zoho Mail Admin Console → **Email Authentication → DKIM** → copiar el registro CNAME
2. Agregarlo en Cloudflare:
   - **Type:** CNAME
   - **Name:** el que entrega Zoho (ej: `zmail._domainkey`)
   - **Target:** el valor que entrega Zoho

---

## Paso 7 — Crear las cuentas de correo

En Zoho Mail Admin Console → **Mail Accounts → Add User**

| Cuenta sugerida | Uso |
|---|---|
| `hola@casaagora.com` | Contacto general / bienvenida |
| `reservas@casaagora.com` | Reservas de coworking/habitaciones |
| `admin@casaagora.com` | Administración interna |

---

## Verificación final

- [ ] `casaagora.com` registrado y activo en Cloudflare
- [ ] Dominio verificado en Zoho Mail
- [ ] Registros MX configurados
- [ ] Registro SPF configurado
- [ ] Registro DKIM configurado
- [ ] Enviar email de prueba a Gmail externo y verificar que llega
- [ ] Verificar configuración en https://mxtoolbox.com/SuperTool.aspx
- [ ] Apps móviles Zoho Mail instaladas (iOS/Android)

---

## Tiempo estimado

| Fase | Tiempo |
|---|---|
| Registro del dominio | 10-15 min |
| Setup Zoho + verificación DNS | 30-60 min |
| MX, SPF, DKIM | 15 min |
| Crear cuentas y probar | 10 min |
| **Total** | **~1-2 horas** |

---

## Notas

- Cloudflare cobra el mismo precio año 1 y año 2 — sin sorpresas de renovación
- Zoho Mail Free es permanentemente gratis (no trial)
- Si en el futuro necesitan más almacenamiento: Zoho Mail Lite = $1/usuario/mes
- Este dominio será también el que use el sitio web cuando esté listo
