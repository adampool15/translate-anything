# Modelo de datos

Tradúcelo **no tiene base de datos**. Estas son las estructuras que maneja y dónde viven.

```mermaid
erDiagram
  AJUSTES ||--o{ SITIO_SIEMPRE : incluye
  PESTANA ||--o| ELECCION_PESTANA : tiene
  PESTANA ||--o| ESTADO_PESTANA : tiene
  PETICION }o--|| IDIOMA : destino
  PETICION ||--o| TRADUCCION : produce
  MOTOR ||--o{ TRADUCCION : genera
  MOTOR ||--|| LIMITE : controlado_por

  AJUSTES {
    string target
    string ocrSource
    string engine
    string theme
  }
  SITIO_SIEMPRE {
    string host
  }
  ELECCION_PESTANA {
    string site
    bool active
  }
  ESTADO_PESTANA {
    int count
    string error
  }
  PESTANA {
    int id
  }
  PETICION {
    string text
    string source
    string target
  }
  TRADUCCION {
    string text
    string detected_source
    string engine
  }
  IDIOMA {
    string tag
  }
  MOTOR {
    string id
    string locality
  }
  LIMITE {
    int capacity
    float per_second
  }
```

| Dato | Dónde | Duración |
|---|---|---|
| Ajustes y sitios "siempre en español" | `chrome.storage.local` | Hasta desinstalar |
| Elección y estado por pestaña | `chrome.storage.session` | Sesión del navegador |
| Caché de traducciones | Memoria | Hasta cerrar |
| Ajustes de la aplicación | `localStorage` de la ventana | Hasta desinstalar |
| Modelos locales | Caché del navegador o de la ventana | Hasta borrarla |
| Diccionario | `vendor/dict/en-es.json`, palabra y significado | Incluido |

Mensajes entre programas: la extensión envía `{"text": "..."}` a la aplicación (máx. 64 KB y
5000 caracteres). El MCP expone `translate` con `text` y `target`.
El texto traducido no se guarda en disco ni se registra.
