# Nomás

Traduce donde estás, sin salir de la página. Código abierto, GPL-3.0-or-later.

**Estado:** en desarrollo temprano. Hay una primera extensión que traduce texto; no hay aplicación de Windows todavía.

| Paso | Estado |
|---|---|
| Núcleo: dominio, caché, límite de tasa, idempotencia, política local | Hecho |
| Motores de traducción | Pendiente |
| Aplicación de Windows | Pendiente |
| Extensión: texto de la página y de juegos incrustados | Primera versión |
| Extensión: texto dentro de imágenes | Pendiente |
| OCR, modo sin internet, MCP, instalador | Pendiente |

## Instalar la extensión (Brave o Chrome)

1. Abre `brave://extensions` o `chrome://extensions` y activa **Modo de desarrollador**.
2. Pulsa **Cargar descomprimida** y elige la carpeta `extension`.
3. Recarga la página, pulsa el icono de Nomás y marca **Traducir esta pestaña**
   o **Siempre en español en este sitio**.

El texto visible se envía a un servicio gratuito y no oficial de Google Translate. Puede fallar
o limitar las peticiones. No lo actives en páginas con datos sensibles.

Diseño completo en `docs/superpowers/specs/`.

## Desarrollo

    cargo test --workspace
    ./scripts/check-file-length.sh
    cd extension && npm test && python3 e2e/run.py
