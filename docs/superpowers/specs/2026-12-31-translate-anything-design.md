# Translate Anything: especificación y blueprint

Nombre de trabajo. Traduce donde estás, sin llevarte a otra página.

## 1. Intención
El usuario pierde el hilo cada vez que "Traducir" lo manda a otra página.
Éxito: traduce una palabra, un párrafo, una página, una imagen o un juego web
sin salir de donde está, y sin que la herramienta estorbe.

## 2. Objetivos, no objetivos y anti-objetivos
Objetivos: selección, página completa, imágenes, capturas, voz (original y traducción),
idiomas configurables, sitios "siempre en español", modo sin internet, MCP, Windows.
No objetivos de la v1: macOS, Linux, Android, sincronización, cuentas, telemetría.
Anti-objetivos: abrir pestañas para traducir, tapar la navegación, enviar texto a la
nube en modo local, guardar credenciales de suscripciones.

## 3. Restricciones
- Licencia GPL-3.0-or-later.
- Núcleo y escritorio en Rust. Extensión en TypeScript/Vue (parte de Translate It, Apache-2.0).
- Windows 10/11 x64. Brave y Chrome, Manifest V3.
- Cada archivo de código propio: máximo 200 líneas.

## 4. Enfoques considerados
| Enfoque | A favor | En contra |
|---|---|---|
| A. Extensión y app independientes que se conectan (elegido) | Cada pieza sirve sola | Código base grande que recortar |
| B. La app es el cerebro | Más Rust, menos duplicado | La extensión no sirve sin el .exe |
| C. Partir de Translate It y rTranslate | Arranque rápido | rTranslate sin pruebas y con dependencias modificadas |

## 5. Arquitectura
```
extension/  (TS/Vue, MV3)  ── native messaging ──┐
apps/desktop (Rust, Tauri 2) ────────────────────┼─> crates/application ─> crates/domain
apps/mcp     (Rust, stdio)  ─────────────────────┘          ^
crates/engines, crates/ocr, crates/speech  ── implementan los puertos del dominio
```
Regla de dependencias: domain no conoce a nadie. application solo conoce domain.
Los adaptadores implementan puertos. Las apps los ensamblan.

## 6. Modelo de datos
| Tipo | Campos | Reglas |
|---|---|---|
| Language | etiqueta | 2 o 3 letras, región opcional |
| TranslationRequest | text, source (Auto o idioma), target | texto no vacío, máx. 5000 caracteres |
| Translation | text, detected_source, engine | |
| Settings (fase 2) | idiomas, política, motores, atajos | archivo local, sin secretos |
| SiteRule (fase 3) | host, siempre traducir, destino | |
Claves de API: Administrador de credenciales de Windows, nunca en archivos.

## 7. Reglas de comportamiento
- Caché acotada en memoria. Los errores no se guardan.
- Idempotencia: peticiones idénticas simultáneas hacen una sola llamada al motor.
- Límite de tasa por motor, con reintento en el siguiente motor.
- Política `LocalOnly`: nunca se llama a un motor en la nube.
- Los registros nunca contienen el texto traducido.

## 8. Motores
Por defecto: un motor gratuito en línea, sin clave. Aviso: puede limitar o dejar de funcionar.
Opcionales: API key (DeepSeek, OpenAI compatible, Claude, DeepL) y locales (Ollama, Bergamot).
MCP deja que un agente use la app. No permite que la app use la suscripción del agente.

## 9. Imágenes y juegos web
1. Marcos incrustados: el script de contenido corre en todos los frames.
2. Imágenes `<img>`: OCR y texto superpuesto.
3. Lienzos y fondos CSS: captura de la parte visible, OCR y superposición.
"Siempre en español" por sitio: retraduce cuando cambia el contenido.

## 10. Seguridad
- Sin `unsafe` en crates propios, salvo adaptadores de Windows aislados y revisados.
- Native messaging: solo el ID de la extensión, tamaño máximo por mensaje, esquema validado.
- Permisos de la extensión mínimos. Sin código remoto.
- MCP solo por stdio. Sin puertos de red abiertos.
- CI: clippy sin avisos, `cargo audit`, límite de líneas, pruebas en Windows.

## 11. Metodología
ODD (Organic Driven Development): el proceso se ajusta al tamaño del cambio. Lo pequeño se hace
sin ceremonia; lo grande lleva un documento por función en `odd/tasks/` con alcance, tareas,
evidencia y pendientes. SDD: esta especificación manda. TDD: prueba que falla, código mínimo,
commit. SOLID mediante puertos pequeños e inyección de dependencias.

**Cambio del 2026-12-31:** la extensión de texto se adelanta al paso 2 porque resuelve el problema
principal. Se escribió desde cero y pequeña, sin recortar Translate It; de los proyectos revisados
no se copió código.

**Cambio en 0.5.0:** a pedido del usuario se publican macOS y Linux como experimentales. La extensión
es JavaScript sin paso de compilación, no TypeScript/Vue. El MCP y el enlace viven en `crates/bridge`
y en el mismo ejecutable de la aplicación.

## 12. Orden de construcción
1. Núcleo: dominio y caso de uso de traducción.
2. Motores en línea y consola de prueba.
3. Escritorio: atajo global, selección, ventana flotante, voz.
4. Extensión: fork recortado de Translate It, sitios "siempre en español".
5. Native messaging entre extensión y app.
6. OCR: imágenes, lienzos y capturas.
7. Modo sin internet: modelos y voces locales.
8. Servidor MCP.
9. Instalador .exe, publicación y firma.
Cada paso tiene su propio plan en `docs/superpowers/plans/`.

## 13. Criterios de aceptación de la v1
- Seleccionar texto muestra la traducción junto a él, sin cambiar de página.
- Se puede escuchar el original y la traducción.
- Un juego web incrustado con texto en imagen se ve en español.
- En modo local no sale ninguna petición de red.

## 14. Pendiente de decidir
- Firma del .exe: sin certificado, Windows mostrará una advertencia.

## 15. Lo que queda a criterio de quien construye
Detalles internos de cada módulo que respeten las secciones 5 a 10.

## 16. CLAUDE.md del proyecto
Ver `CLAUDE.md` en la raíz del repositorio.
