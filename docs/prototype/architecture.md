# Arquitectura de la demo

```mermaid
flowchart LR
  UI[React ES/EN] --> Filters[Filtros y navegación]
  UI --> Confirm[Confirmación explícita]
  Confirm --> Schema[Datos acotados con Zod]
  Schema --> State[Estado local]
  State --> Local[localStorage opcional]
  State --> Audit[Actividad ficticia]
  UI --> Matrix[Matriz conceptual / sin permisos]
```

Los cuatro nombres y correos `example.com` son datos sintéticos ya presentes en la revisión. Solo se modifican roles y estados de ejemplo; los eventos recogen sujeto, tipo, anterior, nuevo y fecha local. Se validan las formas y límites antes de aceptar datos del navegador. Se detecta otra pestaña mediante eventos `storage` y se compara la revisión antes de guardar: esto reduce sobrescrituras, no es una transacción atómica. Si `localStorage` falla, se continúa en memoria y se informa. La matriz y el recorrido no establecen permisos ni sesiones.

Referencias de patrones, no recursos copiados: [WorkOS Activity Log](https://workos.com/docs/dashboard/team-activity) para actor, objetivo, acción y fecha; [Clerk roles y permisos](https://clerk.com/docs/guides/organizations/control-access/roles-and-permissions) para distinguir rol de permiso; [W3C diálogo modal](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) para foco y cierre con teclado.
