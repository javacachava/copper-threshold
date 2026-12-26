# Arquitectura de Copper Threshold

Este documento sigue el esquema [arc42](https://arc42.org/) en versión reducida y usa el modelo [C4](https://c4model.com/) para los diagramas. Describe dos cosas por separado, para que nadie confunda una con la otra:

- **Prototipo (hoy):** lo que el repositorio ejecuta realmente.
- **Producción (objetivo):** el diseño al que se llegaría, derivado de la [especificación](SPEC.md) y razonado en los [ADR](adr).

## 1. Objetivos y alcance

Copper Threshold es un estudio de identidad y acceso para una aplicación pequeña: quién es cada persona, qué puede hacer y qué quedó registrado. Su valor está en integrar bien un proveedor de identidad existente y en negar por defecto, no en construir un proveedor propio.

| Objetivo | Cómo se mide |
|---|---|
| Solo entra quien se autentica con un proveedor de confianza | El servidor de recursos valida firma, emisor, audiencia y expiración de cada token |
| Un lector no escribe | Una petición de escritura de un lector recibe 403 aunque tenga una asignación de escritura |
| El acceso directo a un recurso ajeno se deniega | Un identificador de otro propietario recibe 404 sin revelar su existencia |
| Un acceso revocado deja de servir | Suspender a una persona en el proveedor cierra su sesión; el acceso a la API caduca en minutos |
| Cada acción relevante queda registrada sin secretos | El registro de auditoría contiene actor, acción, objeto y resultado, nunca tokens ni contraseñas |
| El navegador no guarda credenciales | Ningún token en `localStorage`; la sesión es una cookie `HttpOnly` |

**Fuera de alcance:** criptografía propia, certificaciones, SSO corporativo real y administración de IAM de terceros.

## 2. Restricciones

- No se desarrolla un proveedor de identidad: se integra Keycloak con un realm propio y una base de datos separada.
- Los tokens no se persisten en el navegador; la API valida emisor, audiencia, expiración y permisos.
- Denegación por defecto en toda ruta y todo recurso.
- Configuración reproducible del realm sin contraseñas ni secretos de producción; las pruebas usan solo credenciales de prueba.
- El prototipo debe poder alojarse como sitio estático y no puede pedir contraseñas ni códigos.

## 3. Contexto

```mermaid
flowchart LR
    admin(["Administrador"])
    editor(["Editor"])
    viewer(["Lector"])
    ct["Copper Threshold<br/>estudio de acceso, API<br/>y auditoría"]
    kc["Keycloak<br/>identidad, TOTP y passkeys"]
    sso["SSO corporativo real<br/>fuera de alcance"]
    admin --> ct
    editor --> ct
    viewer --> ct
    ct -->|"OIDC"| kc
    kc -.-> sso
    classDef out stroke-dasharray: 4 3,color:#6b6259
    class sso out
```

## 4. Estrategia de la solución

| Decisión | Prototipo (hoy) | Producción (objetivo) | Registro |
|---|---|---|---|
| Quién autentica | Nadie: datos ficticios | Keycloak (OIDC, TOTP y passkeys) | [ADR 0002](adr/0002-keycloak-como-proveedor-de-identidad.md) |
| Sesión del navegador | No existe | BFF con PKCE y cookie `HttpOnly` | [ADR 0003](adr/0003-bff-pkce-y-revocacion-de-sesion.md) |
| Revocación | Cambio de estado local | Cierre de sesión por canal de retorno y tokens de vida corta | ADR 0003 |
| Autorización | Matriz conceptual | Rol como techo más asignación por objeto, denegación por defecto | [ADR 0004](adr/0004-autorizacion-por-objeto-y-auditoria.md) |
| Auditoría | Lista local de 100 eventos | Tabla de solo agregar con consulta paginada | ADR 0004 |
| Datos del prototipo | Almacenamiento local | PostgreSQL con Flyway | [ADR 0001](adr/0001-datos-locales.md) |

## 5. Vista de bloques

### 5.1 Prototipo (hoy)

```mermaid
flowchart TB
    subgraph browser["Navegador"]
        ui["Interfaz React<br/>resumen · identidades · roles · actividad · recorrido"]
        domain["Dominio y esquemas Zod<br/>domain.ts"]
        store[("localStorage<br/>copper-threshold-react-v1")]
    end
    ui --> domain
    domain --> store
```

El estado es un documento con `revision`, exactamente cuatro identidades (rol y estado) y hasta 100 eventos. Se valida con Zod al leerlo y al cambiarlo; un estado inválido se descarta, y si `localStorage` no está disponible, la interfaz sigue en memoria e informa. La `revision` y el evento `storage` avisan de cambios hechos en otra pestaña: reduce sobrescrituras, pero no es una transacción.

### 5.2 Producción (objetivo)

```mermaid
flowchart TB
    user(["Usuario"])
    subgraph borde["Borde"]
        proxy["Proxy inverso<br/>HTTPS"]
    end
    subgraph app["Aplicación"]
        spa["SPA React<br/>estudio de acceso"]
        bff["BFF Spring Boot<br/>sesión, PKCE, CSRF"]
        api["API Spring Boot<br/>servidor de recursos"]
    end
    subgraph idp["Identidad"]
        kc["Keycloak<br/>realm copper-threshold"]
        kcdb[("PostgreSQL de Keycloak<br/>credenciales propias")]
    end
    appdb[("PostgreSQL de la aplicación<br/>Flyway")]
    user --> proxy
    proxy --> spa
    proxy --> bff
    bff -->|"código con PKCE"| kc
    bff -->|"token de acceso"| api
    api -->|"claves públicas"| kc
    api --> appdb
    kc --> kcdb
```

Keycloak y la aplicación no comparten base de datos, usuario ni credenciales. La consola de administración de Keycloak no se expone al borde. La API es un servidor de recursos sin estado: no conoce la sesión del navegador, solo valida el token que recibe.

## 6. Vista de ejecución

### 6.1 Inicio de sesión con PKCE y segundo factor (objetivo)

```mermaid
sequenceDiagram
    actor U as Usuario
    participant S as SPA
    participant B as BFF
    participant K as Keycloak
    U->>S: Abrir la aplicacion
    S->>B: GET /api/me
    B-->>S: 401 sin sesion
    S->>B: Ir a /login
    B->>B: Crear state, nonce y code_verifier de PKCE
    B-->>U: Redireccion a Keycloak con code_challenge
    U->>K: Usuario y contrasena, o passkey
    K->>U: Solicitar segundo factor TOTP
    U->>K: Codigo de un solo uso
    K-->>U: Redireccion a la aplicacion con el codigo
    U->>B: Devolver el codigo y el state
    B->>K: Canjear codigo con code_verifier
    K-->>B: Tokens de identidad y acceso
    B->>B: Validar firma, emisor, audiencia y nonce
    B-->>U: Cookie de sesion HttpOnly
    S->>B: GET /api/me con la cookie
    B-->>S: Perfil y roles
```

Los tokens viven solo en el servidor del BFF. El navegador conserva la cookie de sesión, que no puede leer ningún script.

### 6.2 Decisión de acceso a un recurso (objetivo)

```mermaid
flowchart TD
    req(["Petición a un recurso"]) --> tok{"Token válido<br/>firma, emisor, audiencia, expiración"}
    tok -->|"no"| d401["401"]
    tok -->|"sí"| subj["Resolver el sujeto<br/>emisor y subject"]
    subj --> read{"Tiene asignación<br/>de lectura sobre el objeto"}
    read -->|"no"| d404["404 sin revelar el objeto<br/>y auditar la denegación"]
    read -->|"sí"| act{"El rol permite la acción<br/>y la asignación la incluye"}
    act -->|"no"| d403["403 y auditar la denegación"]
    act -->|"sí"| ok["Ejecutar y auditar<br/>si es una escritura"]
```

El rol fija el techo (un lector nunca escribe) y la asignación fija el alcance (qué objetos). El permiso efectivo es la intersección de ambos.

### 6.3 Revocación del acceso (objetivo)

```mermaid
sequenceDiagram
    actor A as Administrador
    participant K as Keycloak
    participant B as BFF
    participant P as API
    A->>K: Suspender la cuenta
    K->>K: Invalidar las sesiones de la persona
    K->>B: Cierre de sesion por canal de retorno con logout token
    B->>B: Verificar el logout token y cerrar la sesion
    Note over B,P: El siguiente intento de la persona exige iniciar sesion de nuevo
    P->>P: Un token ya emitido sigue siendo valido hasta que caduca
    Note over P: Ventana maxima igual a la vida del token de acceso
```

La política documentada es: la sesión del navegador termina de inmediato; un token de acceso ya emitido puede seguir válido hasta su caducidad (cinco minutos). Para acciones sensibles (conceder o revocar permisos) la API exige además un token reciente.

## 7. Vista de despliegue

- **Prototipo:** archivos estáticos (`dist/`) en cualquier alojamiento.
- **Producción:** Docker Compose con proxy HTTPS, SPA, BFF, API, Keycloak y dos instancias de PostgreSQL (una para Keycloak, otra para la aplicación). WebAuthn exige un contexto seguro: HTTPS o `localhost`. Con Keycloak detrás de un proxy hay que configurar nombre de host y cabeceras reenviadas. Las copias de seguridad se hacen por separado para cada base de datos.

## 8. Modelo de datos

### 8.1 Prototipo: entidades de los esquemas Zod

```mermaid
erDiagram
    SNAPSHOT ||--|{ IDENTITY : "exactamente 4"
    SNAPSHOT ||--o{ EVENT : "hasta 100"
    IDENTITY ||--o{ EVENT : "sujeto"

    SNAPSHOT {
        int revision "control entre pestañas"
    }
    IDENTITY {
        string id PK "morgan jordan taylor sam"
        string role "admin editor viewer"
        string status "active suspended"
    }
    EVENT {
        uuid id PK
        string subject FK
        string kind "role status"
        string from "valor anterior"
        string to "valor nuevo"
        datetime at
    }
```

Nombres y correos (`example.com`) son constantes ficticias del código, no datos del estado.

### 8.2 Producción: modelo relacional de la aplicación

Keycloak conserva usuarios, credenciales y roles de realm. La aplicación guarda únicamente lo necesario: una referencia al sujeto, los recursos, las asignaciones por objeto y la auditoría. Las cuatro entidades son las de la [especificación](SPEC.md).

```mermaid
erDiagram
    SUBJECT_REF ||--o{ RESOURCE : "es propietario de"
    SUBJECT_REF ||--o{ PERMISSION_ASSIGNMENT : "recibe"
    RESOURCE ||--o{ PERMISSION_ASSIGNMENT : "se concede sobre"
    SUBJECT_REF ||--o{ AUDIT_EVENT : "actúa en"

    SUBJECT_REF {
        uuid id PK
        text issuer "emisor OIDC"
        text subject "unico con el emisor"
        text display_name "cache opcional"
        timestamptz first_seen_at
        timestamptz last_seen_at
    }
    RESOURCE {
        uuid id PK
        text kind "project collection"
        text name
        uuid owner_id FK
        timestamptz created_at
    }
    PERMISSION_ASSIGNMENT {
        uuid id PK
        uuid resource_id FK
        uuid subject_id FK
        text permission "read write manage"
        uuid granted_by FK
        timestamptz granted_at
        timestamptz revoked_at "nula si esta vigente"
    }
    AUDIT_EVENT {
        uuid id PK
        timestamptz at
        uuid actor_id FK
        text action
        text target_kind
        uuid target_id
        text outcome "allowed denied"
        text reason_code
        text request_id
    }
```

Restricciones principales:

- `SUBJECT_REF (issuer, subject)` único; no se guardan correo, contraseña ni teléfono.
- `PERMISSION_ASSIGNMENT (resource_id, subject_id, permission)` único mientras `revoked_at` sea nula (índice parcial en SQL de la migración).
- `AUDIT_EVENT` es de solo agregar: el rol de la aplicación tiene `INSERT` y `SELECT`, sin `UPDATE` ni `DELETE`.
- El rol (administrador, editor, lector) vive en Keycloak y viaja como reclamación del token; no se duplica en la base de datos.

## 9. Conceptos transversales

| Tema | Decisión |
|---|---|
| Autenticación | Solo en Keycloak; la aplicación nunca ve una contraseña |
| Segundo factor | TOTP obligatorio para administrador y editor; passkeys disponibles ([ADR 0002](adr/0002-keycloak-como-proveedor-de-identidad.md)) |
| Sesión | Cookie `HttpOnly`, `Secure`, `SameSite=Lax`; protección CSRF para peticiones que cambian estado |
| Autorización | Denegación por defecto; rol como techo y asignación por objeto; comprobación siempre en el servidor |
| Auditoría | Registro de escrituras y denegaciones; sin tokens, contraseñas ni cargas completas |
| Privacidad | Mínimo de datos personales; la aplicación guarda referencias, no perfiles |
| Seguridad de la configuración | Realm exportado sin secretos; secretos de cliente por variables o almacén de secretos; criterios de [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) nivel 1 como mínimo |
| Accesibilidad | WCAG 2.2 AA: diálogo con foco controlado y matriz con desplazamiento accesible |

## 10. Calidad

| Escenario | Respuesta esperada |
|---|---|
| Un lector intenta crear o editar | 403 y evento de auditoría de denegación |
| Una persona pide un recurso de otro propietario | 404; sin pista de que existe |
| Un token con audiencia distinta o expirado llega a la API | 401 |
| Se suspende una cuenta | La sesión del BFF se cierra por canal de retorno; el token de acceso caduca en cinco minutos como máximo |
| Se pierde el segundo factor | Recuperación gestionada en Keycloak con verificación del administrador; queda en el registro de Keycloak |
| Se intenta modificar un evento de auditoría | Imposible con el rol de la aplicación |

## 11. Riesgos y deuda técnica

| Riesgo | Mitigación |
|---|---|
| Operar Keycloak (actualizaciones, copias, configuración detrás de proxy) | Versión fijada, realm como código, copia separada de su base de datos y prueba de restauración |
| Un token emitido sigue válido hasta caducar | Vida corta de cinco minutos y token reciente para acciones sensibles ([ADR 0003](adr/0003-bff-pkce-y-revocacion-de-sesion.md)) |
| El cierre de sesión por canal de retorno depende de la configuración de sesión del BFF | Se prueba de extremo a extremo con un Keycloak real en CI |
| Las pruebas automáticas dan falsa confianza | Casos negativos de acceso obligatorios y revisión de seguridad manual antes de publicar |
| El modelo de permisos crece más allá de dos tipos de recurso | Revisar herramientas de autorización basada en relaciones ([ADR 0004](adr/0004-autorizacion-por-objeto-y-auditoria.md)) |

## 12. Glosario

- **OIDC:** capa de identidad sobre OAuth 2.0.
- **PKCE:** prueba de posesión del código de autorización que evita su uso por un tercero.
- **BFF:** servidor intermedio que guarda los tokens y entrega al navegador solo una cookie de sesión.
- **TOTP:** código de un solo uso basado en el tiempo.
- **Passkey:** credencial WebAuthn resistente al *phishing*.
- **Servidor de recursos:** API que acepta tokens y decide el acceso.
- **IDOR:** acceso a un objeto ajeno por manipular un identificador.
