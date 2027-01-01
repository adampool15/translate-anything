# 0.7.1: texto no encontrado en imágenes

Síntoma: "No encontré texto en la imagen" en una imagen de Reddit con mucho texto.

Causa: Tesseract separa letras y fondo con un solo umbral de brillo. Sobre fotos o varios
colores, las letras desaparecen y devuelve cero párrafos.

Corrección: tres pasadas (`ocr-passes.js`) y agrupación por líneas y columnas (`ocr-blocks.js`).

Además se elige la copia más grande del `srcset` y se buscan imágenes dentro de componentes web
(`content/picture.js`).

Prevención: pruebas unitarias y dos imágenes de regresión (`meme.webp`, `comic.webp`) en
`e2e/test_images.py`, que fallaban antes del cambio.

Límites: letra muy pequeña (imágenes de 320 px con mucho texto) y fuentes decorativas.
No se pudo probar con la imagen original del reporte.
