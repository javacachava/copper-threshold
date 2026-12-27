# Copper Threshold

**Estudio de identidad y acceso: directorio de identidades, roles, recursos, actividad y un recorrido de acceso que explica cómo se inicia sesión, se verifica la identidad y se concede o se niega un permiso.**
El repositorio contiene el prototipo funcional de la interfaz y el diseño de la integración de producción con Keycloak, Spring Boot y PostgreSQL. No implementa criptografía ni un proveedor de identidad propio, y no contiene autenticación real.

*English: identity and access studio with a directory, roles, resources, activity log and an access journey. Includes the production design: Keycloak (OIDC, TOTP, passkeys), a Spring Boot BFF and resource server, and per-object authorization with an audit trail.*

[![CI](https://github.com/javacachava/copper-threshold/actions/workflows/ci.yml/badge.svg)](https://github.com/javacachava/copper-threshold/actions/workflows/ci.yml)

[Demo en vivo](https://oliverascencio.com/demos/copper-threshold/) · [Arquitectura](docs/ARCHITECTURE.md) · [Hoja de ruta](docs/ROADMAP.md) · [Decisiones (ADR)](docs/adr) · [Índice de documentación](docs/README.md)

![Resumen del estudio de acceso de Copper Threshold](docs/evidence/copper-threshold-vite-1440.png)

## Estado

> **Prototipo, versión 0.1.0.** La interfaz y las reglas de los datos de ejemplo funcionan y están probadas. **No hay inicio de sesión, ni verificación en dos pasos, ni autorización real:** las cuatro identidades son ficticias (`example.com`), los cambios son locales y la interfaz nunca pide contraseñas, códigos ni biometría.

| Área | Estado | Detalle |
|---|---|---|
| Resumen, identidades, roles y recursos, actividad y recorrido de acceso | Implementado | React 19, Vite 8 y TypeScript estricto; español e inglés; tema con identidad propia (Overpass). |
| Directorio de ejemplo | Implementado | Cuatro identidades ficticias; búsqueda por nombre o correo y filtros por rol y estado; detalle en un diálogo nativo con foco controlado. |
| Cambio de rol y de estado | Simulado | Se confirma y se aplica a datos locales; cada cambio genera un evento (sujeto, tipo, valor anterior y nuevo, fecha; hasta 100). No modifica ninguna cuenta real. |
| Matriz de roles y recursos | Concepto | Describe lo que cada rol *podría* hacer; la propia pantalla indica que no aplica permisos. |
| Persistencia | Simulado | `localStorage` versionado con control de revisión entre pestañas; si no está disponible, continúa en memoria e informa. |
| Inicio de sesión, TOTP y passkeys | Diseñado | Keycloak con realm propio. Ver [ADR 0002](docs/adr/0002-keycloak-como-proveedor-de-identidad.md). |
| BFF, PKCE y sesión `HttpOnly`; revocación | Diseñado | Spring Boot; cierre de sesión por canal de retorno. Ver [ADR 0003](docs/adr/0003-bff-pkce-y-revocacion-de-sesion.md). |
| API con autorización por objeto y auditoría | Diseñado | Servidor de recursos que valida emisor, audiencia y expiración; denegación por defecto. Ver [ADR 0004](docs/adr/0004-autorizacion-por-objeto-y-auditoria.md). |
| Criptografía propia, certificaciones, SSO corporativo real y administración de IAM de terceros | Fuera de alcance | El producto integra un proveedor existente; no lo reemplaza. |

## Qué incluye

- **Resumen:** totales de identidades con acceso activo y suspendido y un «calendario de llaves» que se actualiza con los cambios hechos en la demo.
- **Identidades:** directorio filtrable, detalle de cada identidad y controles locales de rol (administrador, editor, lector) y de estado (activo, suspendido) con confirmación explícita.
- **Roles y recursos:** modelo conceptual de roles, dos recursos de ejemplo (un proyecto y una colección) y una matriz accesible de acciones por rol, con desplazamiento horizontal en pantallas estrechas.
- **Actividad:** registro de los cambios locales con el detalle de quién, qué y cuándo.
- **Recorrido de acceso:** explicación en tres pasos (ingresar, verificar la identidad, otra opción) que ilustra el diseño de producción sin pedir ningún dato.
- **Calidad de interfaz:** español e inglés, movimiento reducido, teclado y comprobación automática con axe en Chromium, Firefox y WebKit.

## Stack

| Capa | Prototipo (hoy) | Producción (objetivo) |
|---|---|---|
| Interfaz | React 19, Vite 8, TypeScript estricto, Zod 4 | Igual |
| Identidad | No existe | Keycloak con realm propio, TOTP y passkeys, y su propia base de datos |
| Sesión del navegador | No existe | BFF de Spring Boot: código de autorización con PKCE y cookie `HttpOnly`; sin tokens en `localStorage` |
| API | No existe | Spring Boot como servidor de recursos OAuth 2 |
| Datos de la aplicación | `localStorage` versionado | PostgreSQL con Flyway: referencias de sujeto, recursos, asignaciones y auditoría |
| Pruebas | Dominio, Playwright y axe | Además JUnit con Testcontainers y pruebas de acceso negativas |
| Despliegue | Archivos estáticos | Docker Compose y proxy con HTTPS |

## Empezar

Requisitos: Node 24 (`nvm use`) y npm.

```sh
npm ci
npm run dev        # http://127.0.0.1:4336/
```

Verificación completa, igual que en CI:

```sh
npm run lint && npm run typecheck && npm run build
npx playwright install --with-deps chromium firefox webkit
npm run preview &  # sirve dist/ en http://127.0.0.1:4337/
COPPER_ORIGIN=http://127.0.0.1:4337 npm test
```

El botón **Reiniciar demo** de la interfaz restablece los datos de ejemplo de este origen.

## Estructura

```text
src/
  domain.ts      Identidades de ejemplo, esquemas Zod, cambio de rol o estado y lectura del almacenamiento
  App.tsx        Estudio: resumen, identidades, roles y recursos, actividad y recorrido
  identity.css   Identidad visual (pátina y cobre)
public/          Marca, tipografías (Overpass, Overpass Mono) y sus licencias
tests/           domain.mjs (reglas de los cambios) y site.mjs (interfaz, siete anchos, axe, tres navegadores)
docs/            Arquitectura, hoja de ruta, ADR, especificación, QA, diseño y evidencias
```

## Documentación

| Documento | Contenido |
|---|---|
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Contexto, bloques, flujos de inicio de sesión, acceso y revocación, modelo de datos y seguridad, con diagramas |
| [ROADMAP.md](docs/ROADMAP.md) | Fases hacia producción y criterios de aceptación |
| [adr/](docs/adr) | Decisiones de arquitectura con alternativas y consecuencias |
| [SPEC.md](docs/SPEC.md) | Especificación del producto de producción |
| [QA.md](docs/QA.md) | Registro histórico de verificaciones del prototipo |
| [design/](docs/design) | Identidad de marca y sistema visual |

## Calidad y seguridad

- TypeScript estricto, ESLint, compilación y pruebas en cada cambio (GitHub Actions con permisos de solo lectura y acciones fijadas por *commit*).
- `npm audit` y Dependabot semanal. Política de reporte en [SECURITY.md](SECURITY.md).
- Las pruebas automáticas no equivalen a una auditoría de seguridad ni a una validación con lector de pantalla o dispositivos físicos.
- El prototipo no recoge datos personales: todo lo que se ve es ficticio y permanece en el navegador.

## Licencia y créditos

El código y los textos propios se publican bajo licencia MIT (véase [LICENSE](LICENSE)). Las tipografías (Overpass y Overpass Mono, SIL OFL), React y Zod (MIT) y los iconos Lucide (ISC) conservan sus licencias; el detalle está en [docs/licenses.md](docs/licenses.md).

Autoría: Oliver Ascencio · [oliverascencio.com](https://oliverascencio.com)
