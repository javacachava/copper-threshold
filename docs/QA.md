# QA — Copper Threshold, fase de revisión local

> Registro histórico de la revisión del prototipo. Menciona maquetas estáticas, capturas y pruebas de revisión que pertenecen al repositorio de portafolio y no se incluyen aquí; las pruebas de este repositorio están en `tests/` y se describen en el README.

Pruebas ejecutadas el 30 de noviembre de 2026 con el servidor HTTP local y `node tests/ui.mjs`: Chromium en anchos 360, 390, 430, 768, 1440 y 1920 px; revisión de desbordamiento de documento, errores de navegador y referencias; filtros por identidad, rol y estado; detalle; cancelación, confirmación y restauración de acceso simulado; actividad, persistencia y reinicio local; alternativa sin JavaScript. Firefox en ancho 390 px: comprobación móvil de recorrido principal.

`node tests/extra.mjs`: navegación con teclado y análisis automático axe en las cuatro vistas y el diálogo a 390 px, sin infracciones automáticas detectadas. Una medición local puntual hasta `networkidle` fue 740 ms; no es un benchmark de producción. El análisis automático no constituye una certificación de accesibilidad.

Las capturas reales de las seis resoluciones están en `captures/`. Se inspeccionaron visualmente el resumen de escritorio y el directorio y diálogo móviles. La variante sin JavaScript explica la limitación y conserva acceso al portal. El estilo incluye preferencias de movimiento reducido.

Pendientes: WebKit requiere una biblioteca del sistema no disponible en este entorno; pruebas con lector de pantalla y dispositivos físicos. No se ha probado ni implementado autenticación, autorización ni seguridad reales. No hay publicación ni aprobación visual implícita.

## Nueva revisión visual · 1 diciembre 2026

`CHROMIUM_PATH=/usr/bin/google-chrome node tests/ui.mjs` pasó los seis anchos, filtros, detalle, confirmación, persistencia, alternativa sin JS y Firefox móvil. `CHROMIUM_PATH=/usr/bin/google-chrome node tests/extra.mjs` pasó teclado y revisión automática axe de vistas y modal. Las limitaciones de WebKit, lectores de pantalla, dispositivos físicos y ausencia de autenticación real permanecen.
# Access journey · 1 diciembre 2026

Se añadió una representación local de ingreso, verificación, recuperación y sesión de ejemplo; no recoge credenciales ni modifica sesiones reales. `CHROMIUM_PATH=/usr/bin/google-chrome node tests/journey.mjs` comprobó selección por teclado, cambios de estado y ausencia de desbordamiento en seis anchuras; axe automático pasó en 390 y 1440 px. WebKit, lector de pantalla y dispositivos físicos siguen pendientes.

## WebKit automatizado · 1 diciembre 2026

`tests/webkit-front.mjs` comprobó filtro de identidad sin resultados en 390 y 1440 px, ausencia de desbordamiento y errores de página, y axe en 390 sin infracciones automáticas. `tests/webkit-depth.mjs` comprobó una alternativa visible sin JavaScript en 390. El navegador WebKit de Playwright se ejecutó con bibliotecas aisladas en `/tmp`; ver `09-qa/validacion-webkit.md`. Son pruebas puntuales en WebKit automatizado, no una prueba de Safari en dispositivo físico ni una certificación.

## Revisión bilingüe · 1 diciembre 2026

`tests/copper-language.mjs` comprobó cinco vistas españolas a 320/360/390/430/768/1440/1920 px, navegación móvil visible, diálogos de confirmación y cancelación, actividad y búsqueda, reinicio, persistencia de cambios ficticios entre idiomas, alternativa sin JS y enlaces desde el portafolio. Axe no detectó infracciones automáticas en las cinco vistas a 390/1440 ni en el diálogo móvil. Firefox y WebKit automatizados comprobaron el recorrido conceptual y la vista conservada al cambiar de idioma. `tests/test_copper_translation.py` comprobó la regeneración idéntica y el rechazo de texto y etiquetas accesibles sin traducir. Se repitieron las pruebas inglesas de seis anchos y del recorrido. Capturas españolas inspeccionadas: `captures/spanish-390.webp` y `captures/spanish-1440.webp`. Faltan revisión editorial, lector de pantalla y pruebas físicas. La interfaz no autentica ni cambia permisos reales.

## Frontend independiente · 2 diciembre 2026

Pasaron lint, tipos, build, `npm ci --dry-run` y `npm audit --audit-level=high` (0 vulnerabilidades). En preview, Chromium comprobó 320, 360, 390, 430, 768, 1440 y 1920 px; axe en las cinco vistas y el diálogo a 390 y 1440; cierre con Escape y retorno de foco. Se probaron filtros y vacíos, cancelación y confirmación de rol/estado, detalles de actividad, matriz conceptual, recorrido, ES/EN, persistencia, reinicio, conflictos entre pestañas, datos corruptos y almacenamiento no disponible. Firefox y WebKit automatizados recorrieron cambio, actividad e idioma en móvil; sin JavaScript se informa la limitación. Capturas en `app-vite/evidence/`.

No se probaron ni implementaron login, MFA, passkeys, autorización, proveedor, sesiones o auditoría de seguridad reales. Pendientes: revisión editorial, lector de pantalla y dispositivos físicos. La comparación de revisiones entre pestañas no es atómica.
