# Documentación de Copper Threshold

Este índice sigue el esquema de [Diátaxis](https://diataxis.fr/): explicación, referencia y guías separadas. Empiece por [ARCHITECTURE.md](ARCHITECTURE.md).

## Arquitectura y plan

- [Arquitectura de Copper Threshold](ARCHITECTURE.md)
- [Hoja de ruta hacia producción](ROADMAP.md)
- [Especificación del producto: Copper Threshold — IAM y acceso](SPEC.md)

## Decisiones de arquitectura (ADR)

- [ADR 0001 · demo sin proveedor de identidad](adr/0001-datos-locales.md)
- [ADR 0002: Keycloak como proveedor de identidad, con TOTP y passkeys](adr/0002-keycloak-como-proveedor-de-identidad.md)
- [ADR 0003: BFF con PKCE y sesión HttpOnly, y política de revocación](adr/0003-bff-pkce-y-revocacion-de-sesion.md)
- [ADR 0004: Autorización por objeto con denegación por defecto y auditoría de solo agregar](adr/0004-autorizacion-por-objeto-y-auditoria.md)

## Prototipo actual

- [Arquitectura de la demo](prototype/architecture.md)
- [Validación · 2 diciembre 2026](prototype/acceptance.md)
- [Operación](prototype/operations.md)
- [QA — Copper Threshold, fase de revisión local](QA.md)

## Identidad y diseño

- [Copper Threshold — identidad visual](design/BRAND.md)
- [Sistema visual — Copper Threshold](design/DESIGN-SYSTEM.md)

## Licencias y créditos

- [Recursos y licencias](licenses.md)
