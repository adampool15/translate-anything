# Nomás

Traduce donde estás, sin salir de la página. Código abierto, GPL-3.0-or-later.

**Estado:** en desarrollo temprano. Todavía no hay aplicación ni extensión instalables.

| Paso | Estado |
|---|---|
| Núcleo: dominio, caché, límite de tasa, idempotencia, política local | Hecho |
| Motores de traducción | Pendiente |
| Aplicación de Windows | Pendiente |
| Extensión de navegador | Pendiente |
| OCR, modo sin internet, MCP, instalador | Pendiente |

Diseño completo en `docs/superpowers/specs/`.

## Desarrollo

    cargo test --workspace
    ./scripts/check-file-length.sh
