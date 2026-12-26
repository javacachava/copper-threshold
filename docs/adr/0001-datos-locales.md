# ADR 0001 · demo sin proveedor de identidad

**Decisión:** usar un directorio fijo ficticio y cambios explícitamente simulados, con confirmación, validación, historial y almacenamiento local optativo. La UI conserva el diseño cobre y no pide contraseñas, códigos ni biometría. **Consecuencias:** el flujo puede revisarse de forma reproducible sin servicios; no prueba autenticación, autorización, MFA, revocación ni trazabilidad de seguridad. `localStorage` y la detección de conflictos entre pestañas no reemplazan las garantías del servidor y proveedor previstos en `SPEC.md`.
