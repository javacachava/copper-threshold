# Especificación del producto: Copper Threshold — IAM y acceso

> Extracto del plan maestro. Describe la versión de producción objetivo. El prototipo implementa solo una parte; consulte la sección *Estado* del README.

**Slug:** `copper-threshold`. **MVP:** integración de identidad demostrativa, no proveedor de identidad desarrollado desde cero.

- Login OIDC, MFA TOTP, passkeys mediante Keycloak, roles admin/editor/viewer, dos recursos con autorización por objeto, revocación de sesión desde proveedor y auditoría de acciones de aplicación. Panel de consulta de eventos, no acceso público a administración global.
- Arquitectura: React/TS; Spring Boot + Spring Security OAuth2 Resource Server; Keycloak con realm propio y PostgreSQL separado lógico/credenciales; aplicación con PostgreSQL/Flyway; BFF server-side con PKCE y sesión HttpOnly, tokens no persistidos en localStorage. Configuración reproducible del realm sin contraseñas ni secretos de producción. Docker Compose local; TLS, hostname y proxy correctos en despliegue.
- Datos: Keycloak conserva usuarios/credenciales; app mantiene SubjectRef, Resource, PermissionAssignment, AuditEvent. API valida emisor, audiencia, expiración y permisos; auditoría sin secretos. Deny by default.
- Identidad: `#1A1A1A`, `#DC9567`, `#734D3A`, `#E8E3DE`; IBM Plex Sans + Mono. Umbral/llave geométrica, tablas auditables y estados claros. (Rehecha el 24 de diciembre de 2026 como libro mayor de pátina y cobre con Overpass; el umbral, las tablas auditables y los estados claros se conservan. Ver `BRAND.md` y `DESIGN-SYSTEM.md`.)
- Aceptación: probar login, MFA y passkey en entorno HTTPS/localhost compatible; viewer no escribe; acceso directo a recurso ajeno denegado; token vencido/revocado según flujo y política documentada; registrar evento sin datos secretos. Usar credenciales de prueba únicamente.
- Excluye: criptografía propia, certificaciones, SSO corporativo real, administración IAM de terceros.



