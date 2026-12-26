# ADR 0003: BFF con PKCE y sesión HttpOnly, y política de revocación

- **Estado:** propuesta aceptada para la versión de producción; el prototipo no tiene sesiones.
- **Fecha:** 2026-12-26

## Contexto

Una aplicación de una sola página no puede guardar secretos, y cualquier token que llegue al JavaScript queda al alcance de un ataque de inyección de código (XSS). La especificación pide un BFF del lado del servidor con PKCE y sesión `HttpOnly`, y que los tokens no se persistan en `localStorage`. Además, «token vencido o revocado» exige una política escrita: qué ocurre exactamente cuando una cuenta se suspende.

## Opciones consideradas

| Opción | A favor | En contra |
|---|---|---|
| **A. BFF con Spring Security (`oauth2Login`), código de autorización con PKCE y cookie `HttpOnly`** | Los tokens nunca llegan al navegador; integra cierre de sesión por canal de retorno; es la recomendación actual para aplicaciones de navegador | Estado de sesión en el servidor; SPA y BFF deben compartir origen |
| B. SPA como cliente público con PKCE y tokens en memoria | Sin servidor intermedio | Los tokens quedan accesibles al JavaScript; la renovación silenciosa complica la seguridad |
| C. Proxy de autenticación genérico delante de la SPA | Rápido de desplegar | Menos control de CSRF, de la política de sesión y del reenvío del token |

## Decisión

Se elige la **opción A**:

- **PKCE exigido siempre.** En Spring Security PKCE se aplica de forma automática a clientes públicos, pero un cliente confidencial (el BFF, con secreto) debe pedirlo expresamente: se activa de forma explícita (`requireProofKey` en la configuración del registro de cliente de las versiones recientes de Spring Security, o el personalizador `withPkce()` en las anteriores) y, en Keycloak, se fija el método `S256` como obligatorio para ese cliente. Se validan además `state` y `nonce`.
- **Sesión:** cookie `HttpOnly`, `Secure` y `SameSite=Lax`, del mismo origen que la SPA mediante el proxy. CSRF con la configuración para aplicaciones de una sola página (`csrf.spa()`).
- **Tokens:** viven solo en la sesión del servidor. El token de acceso dura **5 minutos** y el BFF lo renueva con el token de refresco; el BFF lo retransmite a la API en cada llamada.
- **Revocación y cierre de sesión:**
  1. el **cierre de sesión por canal de retorno** de OIDC (`oidcLogout` con `backChannel` en Spring Security) cierra la sesión del BFF cuando Keycloak invalida la sesión de la persona. La documentación de Spring indica que requiere `oauth2Login` y que la cookie de sesión se llame `JSESSIONID`;
  2. la API, sin estado, acepta un token ya emitido hasta que caduca: la **ventana máxima de exposición es la vida del token de acceso** (5 minutos);
  3. para acciones sensibles (conceder o revocar permisos, cambiar roles) la API exige una autenticación reciente: rechaza un token cuya `auth_time` supere un umbral corto.
- **Cierre de sesión del usuario:** invalida la sesión del BFF y llama al cierre de sesión de Keycloak.

## Consecuencias

- Hay que probar de extremo a extremo con un Keycloak real que suspender una cuenta cierra la sesión del BFF y que la API rechaza el token vencido.
- La política queda documentada y es medible: ventana de 5 minutos, ajustable si el riesgo lo exige (a costa de más renovaciones).
- Si más adelante hace falta revocación inmediata para todos los endpoints, el cambio es consultar la introspección del token en la API, con su coste de latencia.

## Referencias

- [Spring Security: OAuth 2.0 Login y cierre de sesión OIDC](https://docs.spring.io/spring-security/reference/servlet/oauth2/login/index.html)
- [Spring Security: protección CSRF](https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html)
- [RFC 7636: PKCE](https://www.rfc-editor.org/rfc/rfc7636) y [RFC 9700: buenas prácticas de seguridad de OAuth 2.0](https://www.rfc-editor.org/rfc/rfc9700)
- [OpenID Connect Back-Channel Logout 1.0](https://openid.net/specs/openid-connect-backchannel-1_0.html)
