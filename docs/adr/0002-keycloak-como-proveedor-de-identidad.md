# ADR 0002: Keycloak como proveedor de identidad, con TOTP y passkeys

- **Estado:** propuesta aceptada para la versión de producción; el prototipo no autentica a nadie.
- **Fecha:** 2026-12-26

## Contexto

La especificación pide inicio de sesión OIDC, verificación en dos pasos con TOTP, passkeys y revocación de sesión desde el proveedor, y prohíbe expresamente desarrollar un proveedor de identidad desde cero. Almacenar credenciales, recuperar cuentas, limitar intentos y gestionar segundos factores son riesgos que conviene delegar en un producto ya probado.

## Opciones consideradas

| Opción | A favor | En contra |
|---|---|---|
| **A. Keycloak autoalojado, con realm propio y base de datos separada** | Código abierto; OIDC, TOTP y WebAuthn incluidos; los passkeys están integrados y soportados en los formularios por defecto desde la versión 26.4; el realm se exporta como código | Hay que operarlo y actualizarlo; la configuración detrás de un proxy exige cuidado |
| B. Servicio gestionado (Auth0, Okta, Cognito, Entra) | Sin operación propia; funciones avanzadas | Coste y dependencia de un proveedor; menos control del realm; el portafolio no podría reproducirlo en local sin cuentas externas |
| C. Spring Authorization Server | Control total, mismo lenguaje del back end | Es construir un proveedor de identidad, justo lo que se excluye; MFA, recuperación y gestión de credenciales quedarían a cargo del proyecto |
| D. Contraseñas en la base de datos de la aplicación | Lo más simple | Concentra el mayor riesgo en el código propio; sin MFA ni passkeys |

## Decisión

Se elige la **opción A**:

- **Realm propio** (`copper-threshold`) importado al arrancar desde un archivo versionado **sin contraseñas ni secretos**; los secretos de cliente llegan por variables de entorno o un almacén de secretos. Los usuarios de prueba existen solo en el perfil de desarrollo y se documentan como credenciales de prueba.
- **Base de datos separada** para Keycloak: otra instancia, otro usuario y otras credenciales que la base de la aplicación.
- **TOTP** como política de OTP del realm, exigido como acción requerida a administradores y editores.
- **Passkeys:** activar «Enable Passkeys» en la política de WebAuthn sin contraseña, de modo que se ofrezcan en el formulario de inicio de sesión ([documentación de Keycloak](https://www.keycloak.org/docs/latest/server_admin/index.html)). Requiere HTTPS o `localhost`.
- **Roles de realm** `admin`, `editor` y `viewer`, expuestos al API como una reclamación del token.
- **Protección contra fuerza bruta** habilitada en el realm y **consola de administración** accesible solo desde la red interna.
- **Versión fijada** y cambios de versión revisados con las notas de publicación.

## Consecuencias

- El proyecto asume la operación de Keycloak: actualizaciones, copias de seguridad de su base de datos y configuración de nombre de host y cabeceras reenviadas detrás del proxy.
- La integración se limita a OIDC estándar: cambiar a otro proveedor compatible exige tocar solo el BFF y la configuración del servidor de recursos.
- Las pruebas de extremo a extremo necesitan un Keycloak real (contenedor) para ejercitar TOTP, passkeys y el cierre de sesión.

## Referencias

- [Keycloak: guía de administración del servidor](https://www.keycloak.org/docs/latest/server_admin/index.html) (WebAuthn, passkeys, políticas de OTP)
- [Keycloak: notas de publicación](https://www.keycloak.org/docs/latest/release_notes/index.html)
- [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html)
- [OWASP: hoja de autenticación](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
