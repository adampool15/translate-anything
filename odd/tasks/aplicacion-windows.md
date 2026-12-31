# Aplicación de Windows (primera versión)

## Objetivo
Traducir texto seleccionado en cualquier programa de Windows con `Ctrl+Alt+T`, o escribirlo en la ventana.

## Alcance
- Tauri 2 sobre `ta-engines` y `ta-application`. Bandeja, una sola instancia, leer en voz alta.
- Motor local de respaldo compartido con la extensión (inglés a español).
- Portapapeles (texto o imagen) restaurado después de capturar.
- Fuera: OCR de pantalla, diccionario, MCP y conexión con la extensión.

## Evidencia
- `cargo test` en `src-tauri`: captura (2) y servicio (2) pasan; `clippy -D warnings` limpio.
- `e2e/test_ui.py`: la ventana en Chrome, con la política de seguridad de la app; el fallo en línea cae al modelo local real.
- Binario real en Linux con pantalla virtual: `Ctrl+Alt+T` copió la selección de Chrome a la ventana.
- Sin probar: Windows (atajo, bandeja, instalador, restauración del portapapeles) y los servicios en línea reales.
