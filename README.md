# Translate Anything

Traduce cualquier cosa donde estás, sin salir de la página. Código abierto, GPL-3.0-or-later.

**Estado: versión temprana.** La extensión funciona en pruebas automáticas con un motor simulado.
La aplicación de Windows todavía no existe.

## Qué hace la extensión
- Traduce la página y los juegos incrustados en marcos de otros dominios.
- Traduce una selección (clic derecho) y la lee en voz alta.
- Lee texto dentro de imágenes (clic derecho) o de lo que se ve (`Alt+Shift+T`), en tu equipo.
- Si Google y MyMemory bloquean o fallan, traduce en tu equipo (solo de inglés a español). También
  puedes elegir **Solo en mi equipo**. La primera vez descarga un modelo de unos 110 MB.
- Destino: español, inglés, portugués, chino, japonés, coreano, ruso, francés, alemán, italiano.
- Texto en imágenes: inglés, japonés, chino, coreano, ruso, portugués.

## Instalar (Brave, Chrome o Edge)
1. Descarga `translate-anything-extension.zip` desde
   [Releases](https://github.com/adampool15/translate-anything/releases/latest) y descomprímelo.
2. Abre `brave://extensions` o `chrome://extensions` y activa **Modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y elige la carpeta descomprimida.
4. Pulsa el icono y marca **Traducir esta pestaña**. Si algo falla, el mismo cuadro muestra el error.

## Privacidad
En modo automático el texto a traducir se envía a Google Translate (punto no oficial) o a MyMemory.
Con **Solo en mi equipo** no sale ningún texto; solo se descarga el modelo desde Hugging Face.
Las imágenes se leen en tu equipo. No la actives en páginas con datos sensibles.

## Limitaciones
- El motor local es menos preciso que Google y solo va de inglés a español.
- Google y MyMemory pueden bloquear temporalmente por exceso de uso.
- El OCR falla con letras decorativas, texto pequeño o sobre fondos recargados.
- La traducción de imágenes no sigue el desplazamiento: se repite al moverse.
- Una frase partida por negritas o enlaces se traduce por trozos.

## Desarrollo
    cargo test --workspace
    ./scripts/check-file-length.sh
    cd extension && npm ci && npm run vendor && npm test
    python3 e2e/test_text.py && python3 e2e/test_images.py

[Plan](docs/PLAN.md) · [Recursos libres](docs/RECURSOS.md) · [Avisos](NOTICE)
