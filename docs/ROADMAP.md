# Hoja de ruta hacia producción

La [especificación](SPEC.md) define el producto final; esta hoja de ruta ordena el trabajo restante para llegar a él. Cada fase termina con criterios de salida comprobables.

## Situación actual

| Fase | Contenido | Estado |
|---|---|---|
| 0 | Estudio de interfaz con datos ficticios y cambios locales | Hecha (v0.1.0) |
| 1 | Keycloak reproducible y bases de datos separadas | Pendiente |
| 2 | BFF con PKCE y sesión `HttpOnly` | Pendiente |
| 3 | API como servidor de recursos y modelo de datos | Pendiente |
| 4 | Autorización por objeto y auditoría | Pendiente |
| 5 | Segundo factor, passkeys y revocación | Pendiente |
| 6 | Interfaz conectada, endurecimiento y despliegue | Pendiente |

## Fase 1: Keycloak reproducible

- Docker Compose con Keycloak, su propia base de datos PostgreSQL y la base de la aplicación; realm `copper-threshold` importado desde un archivo sin secretos, con tres roles de realm (administrador, editor y lector) y usuarios de prueba solo en el perfil de desarrollo.
- **Salida:** `docker compose up` deja el realm listo; un usuario de prueba inicia sesión con el cliente de la aplicación; el realm exportado no contiene contraseñas ni secretos.

## Fase 2: BFF con PKCE y sesión

- Aplicación Spring Boot con `oauth2Login`, PKCE exigido, cookie de sesión `HttpOnly`, CSRF para peticiones que cambian estado y retransmisión del token a la API ([ADR 0003](adr/0003-bff-pkce-y-revocacion-de-sesion.md)).
- **Salida:** la SPA obtiene el perfil con la cookie; no hay ningún token en `localStorage` ni en el JavaScript; una petición `POST` sin token CSRF se rechaza.

## Fase 3: API y datos

- Servidor de recursos con validación de emisor, audiencia y expiración; migraciones Flyway con el modelo de [ARCHITECTURE.md](ARCHITECTURE.md#82-producción-modelo-relacional-de-la-aplicación) y repositorios por capacidad.
- **Salida:** un token con audiencia errónea o expirado recibe 401; una prueba con Testcontainers aplica las migraciones y crea un recurso.

## Fase 4: autorización por objeto y auditoría

- Comprobación de rol y asignación en cada operación, 404 para objetos sin lectura y 403 para acciones no permitidas, registro de auditoría de solo agregar ([ADR 0004](adr/0004-autorizacion-por-objeto-y-auditoria.md)).
- **Salida (criterios de aceptación de la especificación):**
  - un lector no escribe;
  - el acceso directo a un recurso ajeno se deniega;
  - cada escritura y cada denegación generan un evento sin datos secretos;
  - el rol de la aplicación no puede modificar ni borrar eventos.

## Fase 5: segundo factor, passkeys y revocación

- TOTP obligatorio para administrador y editor, passkeys habilitadas, detección de fuerza bruta y cierre de sesión por canal de retorno.
- **Salida:** inicio de sesión con TOTP y con passkey en un entorno HTTPS o `localhost`; suspender una cuenta cierra su sesión en el BFF; un token vencido se rechaza; la ventana máxima de un token ya emitido queda documentada y medida.

## Fase 6: interfaz conectada, endurecimiento y despliegue

- La SPA consume el BFF mediante una interfaz de acceso a datos con dos implementaciones (local para la demostración y HTTP); consulta paginada de auditoría para administradores.
- Contenedores, proxy con HTTPS, nombre de host y cabeceras reenviadas de Keycloak, copias de seguridad por base de datos con restauración probada y revisión con la lista de [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) nivel 1 como mínimo.
- **Salida:** pruebas de extremo a extremo con un Keycloak real en CI; revisión de accesibilidad con lector de pantalla.

## Definición de terminado (todas las fases)

- Lint, tipos, compilación y pruebas pasan en CI; sin vulnerabilidades altas en `npm audit` ni en las dependencias de Java.
- Documentación y ADR al día; registro de cambios actualizado.
- Sin secretos ni datos personales en el repositorio; credenciales de prueba únicamente.
