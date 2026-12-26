# ADR 0004: Autorización por objeto con denegación por defecto y auditoría de solo agregar

- **Estado:** propuesta aceptada para la versión de producción; el prototipo solo muestra una matriz conceptual.
- **Fecha:** 2026-12-26

## Contexto

Con solo roles, un lector podría pedir el recurso de otra persona cambiando un identificador (IDOR, un caso de control de acceso defectuoso, la categoría que encabeza el [OWASP Top 10](https://owasp.org/Top10/)). La especificación exige autorización por objeto sobre dos recursos, que un lector no escriba, que el acceso directo a un recurso ajeno se deniegue y que se registre cada evento relevante sin datos secretos.

## Opciones consideradas

| Opción | A favor | En contra |
|---|---|---|
| **A. Comprobación en la capa de servicio con seguridad de métodos de Spring y una tabla de asignaciones** | Simple, visible en el código, probada con pruebas unitarias y de integración; suficiente para dos tipos de recurso | La lógica de permisos vive en la aplicación |
| B. Servicios de autorización de Keycloak (UMA, políticas en el proveedor) | Políticas centralizadas | Acopla el modelo de recursos al proveedor; mayor complejidad de operación |
| C. Motor de políticas externo (OPA, Cedar) o de relaciones (OpenFGA, SpiceDB) | Escala a modelos ricos y a muchos tipos de recurso | Infraestructura adicional desproporcionada para dos recursos |
| D. Solo roles (RBAC) | Muy simple | No evita el acceso a objetos ajenos |

## Decisión

Se elige la **opción A**, con el criterio de revisar C si los tipos de recurso o las relaciones crecen:

- **Denegación por defecto:** la cadena de seguridad termina con `denyAll()`; cada ruta y cada método declaran lo que permiten.
- **Permiso efectivo = techo del rol ∩ asignación sobre el objeto.** El rol (administrador, editor, lector) fija las acciones posibles: un lector nunca escribe, aunque tenga una asignación de escritura. La asignación (`PermissionAssignment`) fija sobre qué objetos.
- **Respuestas que no filtran:** 404 si el sujeto no tiene lectura sobre el objeto; 403 si lo ve pero la acción no está permitida.
- **Sujeto resuelto desde el token** (`issuer` y `subject`); nunca desde un parámetro de la petición.
- **Auditoría de solo agregar:** cada escritura y cada denegación inserta un `AuditEvent` con actor, acción, objeto, resultado, código de motivo e identificador de petición. El rol de base de datos de la aplicación tiene `INSERT` y `SELECT` pero no `UPDATE` ni `DELETE` sobre la tabla. No se guardan tokens, contraseñas ni cargas completas.
- **Consulta de eventos:** panel de solo lectura para administradores, paginado y filtrable; sin acceso público a la administración global.
- **Registro del acceso de lectura** solo para recursos marcados como sensibles, para no inflar la tabla.

### Matriz de partida

| Acción | Administrador | Editor | Lector |
|---|:---:|:---:|:---:|
| Leer un recurso con asignación | sí | sí | sí |
| Crear y editar un recurso con asignación de escritura | sí | sí | no |
| Conceder o revocar asignaciones | sí | no | no |
| Consultar la auditoría | sí | no | no |

Es una propuesta de partida; la interfaz del prototipo muestra una matriz conceptual equivalente.

## Consecuencias

- Las pruebas de aceptación incluyen casos negativos obligatorios: lector que escribe (403), recurso ajeno (404), token con audiencia distinta (401) y evento sin datos secretos.
- Cada nuevo endpoint exige su prueba de acceso negativa antes de fusionarse.
- Si se adopta un motor de políticas, el cambio se limita a la interfaz de decisión que hoy implementa la capa de servicio.

## Referencias

- [OWASP Top 10: control de acceso defectuoso](https://owasp.org/Top10/)
- [OWASP: hoja de autorización](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) y [hoja de referencias directas a objetos inseguras](https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html)
- [Spring Security: seguridad de métodos](https://docs.spring.io/spring-security/reference/servlet/authorization/method-security.html)
- [OWASP: hoja de registro de eventos](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
