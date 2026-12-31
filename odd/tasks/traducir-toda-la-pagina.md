# Traducir toda la página, incluidos los juegos incrustados

## Alcance
Extensión MV3 mínima, sin paso de compilación. Texto real de la página, en todos los marcos.
Fuera de alcance: texto dibujado en imágenes o canvas (requiere OCR, paso 6).

## Criterios
- Traduce la página y los iframes de otro dominio, sin salir de ella.
- Traduce el texto que aparece después (juegos que cambian de pantalla).
- "Siempre en español" se recuerda por sitio. Se puede volver al original.
- Nunca envía texto de campos, editores ni código.
- El mismo texto no se pide dos veces. Las peticiones tienen límite de tasa.

## Tareas
- [x] Núcleo: lotes, formato del motor, caché, idempotencia, límite de tasa
- [x] Página: recorrido de texto, observador, restaurar
- [x] Fondo, popup y manifiesto
- [x] Prueba en Chrome real con iframe de otro origen y motor simulado

## Evidencia
- `npm test`: 10 pruebas del núcleo.
- `python3 e2e/run.py`: Chrome real, iframe de otro origen, shadow DOM, texto nuevo, campo privado,
  volver al original y cambio de sitio. Motor simulado: el motor real no se ha probado.

## Pendiente
- Texto en imágenes y canvas (OCR).
- Atributos (placeholder, title, alt).
- Una frase partida por negritas o enlaces se traduce por trozos.
