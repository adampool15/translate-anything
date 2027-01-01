<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/marca/logo-oscuro.svg">
  <img src="docs/marca/logo-claro.svg" width="420" alt="Tradúcelo">
</picture>

**Traduce lo que estás viendo, sin salir de donde estás.**<br>
Extensión para Brave, Chrome y Edge, y aplicación de escritorio. Sin anuncios, sin cuentas y sin telemetría.

[![Descargar para Windows](https://img.shields.io/badge/Descargar-Windows-0F766E?style=for-the-badge)](https://github.com/adampool15/traducelo/releases/latest/download/Traducelo-Windows.exe)
[![Descargar la extensión](https://img.shields.io/badge/Descargar-Extensión-111318?style=for-the-badge&logo=googlechrome&logoColor=white)](https://github.com/adampool15/traducelo/releases/latest/download/Traducelo-Extension.zip)

[macOS (experimental)](https://github.com/adampool15/traducelo/releases/latest/download/Traducelo-macOS.dmg) ·
[Linux AppImage (experimental)](https://github.com/adampool15/traducelo/releases/latest/download/Traducelo-Linux.AppImage) ·
[.deb](https://github.com/adampool15/traducelo/releases/latest/download/Traducelo-Linux.deb) ·
[Todas las versiones](https://github.com/adampool15/traducelo/releases)

[![Versión](https://img.shields.io/github/v/release/adampool15/traducelo?label=versión&color=0F766E)](CHANGELOG.md)
[![Compilación](https://github.com/adampool15/traducelo/actions/workflows/ci.yml/badge.svg)](https://github.com/adampool15/traducelo/actions/workflows/ci.yml)
![Licencia](https://img.shields.io/badge/licencia-GPL--3.0-22c55e)

[Instalación](#instalación) · [Qué hace](#qué-hace) · [Documentación](#documentación) · [Agentes de IA](docs/MCP.md) · [Privacidad](#privacidad) · [Cambios](CHANGELOG.md)

</div>

| Antes | Después |
|:---:|:---:|
| <img src="docs/img/antes.png" width="420" alt="Página de demostración en inglés"> | <img src="docs/img/despues.png" width="420" alt="La misma página en español"> |

## Qué hace

Traduce **texto**: el de páginas web, el que seleccionas y el que lee dentro de imágenes o capturas.
**No traduce video, audio, voz en vivo ni documentos** (PDF, Word). Tampoco subtítulos incrustados en un video.

| | Extensión | Aplicación |
|---|:---:|:---:|
| Traducir la página y los juegos web, y dejar un sitio siempre en español | ✅ | |
| Traducir una selección y escucharla | ✅ | ✅ en cualquier programa |
| Leer texto de imágenes y de la pantalla (OCR en tu equipo) | ✅ | ✅ |
| Diccionario inglés-español sin internet (68 800 entradas) | ✅ | ✅ |
| Motor local cuando los servicios en línea fallan | ✅ | ✅ |
| Tema claro, oscuro o el del sistema | ✅ | ✅ |
| Servidor MCP para agentes de IA | | ✅ |

**Traduce a** español, inglés, portugués, chino, japonés, coreano, ruso, francés, alemán e italiano.
**Lee en imágenes** inglés, japonés, chino, coreano, ruso y portugués.
**Sin internet** traduce de inglés, japonés, chino, coreano y ruso a español (los cuatro últimos pasando por inglés, con menos precisión).

| Diccionario al seleccionar | Extensión, claro | Extensión, oscuro |
|:---:|:---:|:---:|
| <img src="docs/img/seleccion.png" width="420" alt="Burbuja con la definición de la palabra"> | <img src="docs/img/extension-light.png" width="200" alt="Panel de la extensión en modo claro"> | <img src="docs/img/extension-dark.png" width="200" alt="Panel de la extensión en modo oscuro"> |

| Aplicación, claro | Aplicación, oscuro |
|:---:|:---:|
| <img src="docs/img/aplicacion-light.png" width="300" alt="Aplicación en modo claro"> | <img src="docs/img/aplicacion-dark.png" width="300" alt="Aplicación en modo oscuro"> |

Las capturas usan contenido de demostración.

## Instalación

### Extensión
1. Descarga el zip y descomprímelo en una carpeta que no vayas a borrar.
2. Abre `brave://extensions` o `chrome://extensions` y activa **Modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y elige esa carpeta.
4. Recarga la página, pulsa el icono y marca **Traducir esta pestaña**.

### Aplicación en Windows
1. Ejecuta `Traducelo-Windows.exe`. No está firmado: si Windows avisa, pulsa **Más información** y **Ejecutar de todas formas**.
2. Usa los atajos:

| Atajo | Dónde | Acción |
|---|---|---|
| `Ctrl+Alt+T` | Cualquier programa | Traducir el texto seleccionado |
| `Ctrl+Alt+O` | Cualquier programa | Leer y traducir la pantalla principal |
| `Alt+Shift+T` | Navegador | Traducir lo que se ve en la pestaña |

Al cerrar la ventana queda en la bandeja. Abre la aplicación una vez para que el menú
**Enviar a la aplicación** de la extensión la encuentre.

### macOS y Linux (experimental)
Se compilan automáticamente y **nadie los ha probado en un equipo real**. En Mac, abre la app con clic derecho y **Abrir**, y concede los permisos de Accesibilidad y Grabación de pantalla. El enlace con la extensión solo funciona en Windows.

## Cómo funciona

```mermaid
flowchart LR
  T[Texto, selección o imagen] -->|OCR si es imagen| M{Motor}
  M -->|automático| G[Google, luego MyMemory]
  M -->|sin conexión o fallo| L[Modelo local]
  G --> R[Traducción en el mismo sitio]
  L --> R
```

## Documentación
| Documento | Contenido |
|---|---|
| [Arquitectura](docs/ARQUITECTURA.md) | Componentes y procesos |
| [Modelo de datos](docs/MODELO-DE-DATOS.md) | Diagrama entidad-relación |
| [Proceso](docs/PROCESO.md) | SDD, ODD, TDD y publicación |
| [Referencias](docs/REFERENCIAS.md) | Proyectos, modelos y licencias |
| [Marca](docs/marca/PALETA.md) | Logo, colores y 60-30-10 |

## Privacidad

- En modo automático el texto se envía a Google Translate (punto no oficial) o a MyMemory.
- Con **Solo en mi equipo** el texto no sale. La primera vez se descarga cada modelo (unos 110 MB) desde Hugging Face.
- Las imágenes y capturas se leen en tu equipo; solo sale el texto reconocido, si usas el modo automático.
- No uses la traducción en línea con páginas que muestren datos sensibles.

## Limitaciones

- Google y MyMemory pueden bloquear temporalmente por exceso de uso.
- El OCR falla con letras decorativas, texto muy pequeño o fondos recargados.
- La lectura de pantalla de la aplicación muestra la traducción sobre una copia, no sobre el programa original.
- `Ctrl+Alt+T` envía `Ctrl+C`: en una terminal puede interrumpir lo que esté corriendo.
- No traduce video, audio ni documentos.
- Los idiomas de destino son los diez de la lista. No hay versión para Android.

## Comprobar la descarga

Cada versión incluye `SHA256SUMS.txt` con la huella de los archivos.

## Desarrollo

    cargo test --workspace
    ./scripts/check-file-length.sh
    cd extension && npm ci && npm run vendor && npm test
    python3 e2e/test_text.py && python3 e2e/test_images.py && python3 e2e/test_story.py
    cd ../apps/desktop && npm run prepare-ui && python3 e2e/test_ui.py
    cd src-tauri && cargo test

[Especificación](docs/superpowers/specs/2026-12-31-traducelo-design.md) · [Plan](docs/PLAN.md) · [Recursos](docs/RECURSOS.md) · [Avisos de terceros](NOTICE) · [Seguridad](SECURITY.md)

## Créditos

Creado por **Diego Sánchez (Diesan)** · [diesan.pages.dev](https://diesan.pages.dev). Licencia [GPL-3.0](LICENSE).
