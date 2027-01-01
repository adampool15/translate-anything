# Arquitectura

## Componentes
```mermaid
flowchart LR
  subgraph Navegador
    C[Script de contenido] <--> B[Service worker]
    P[Panel] --> B
    B <--> O[Documento offscreen: OCR y modelo local]
  end
  subgraph Escritorio
    V[Ventana Tauri] --> R[bridge] --> A[application] --> D[domain]
    E[engines] -. implementa .-> D
  end
  B -- mensajería nativa --> V
  Agente[Agente de IA] -- MCP por stdio --> R
  B --> N[(Google o MyMemory)]
  E --> N
```

La extensión funciona sola: está escrita en JavaScript y no usa el núcleo en Rust.
En Rust, `domain` no depende de nada y `application` solo depende de `domain`.

## Proceso de traducción en la extensión
```mermaid
sequenceDiagram
  participant C as Contenido
  participant B as Service worker
  participant T as Traductor (caché)
  participant G as Google
  participant M as MyMemory
  participant L as Modelo local
  C->>B: translate(textos visibles)
  B->>T: textos
  T->>T: quita repetidos y agrupa (máx. 1000 caracteres)
  T->>G: lote
  alt Google falla
    T->>M: lote
    alt MyMemory falla
      T->>L: lote
    end
  end
  T-->>B: traducciones
  B-->>C: reemplaza el texto en la página
```
Tras un error 429, ese servicio queda en pausa 10 minutos. Entre llamadas hay 150 ms.
Con **Solo en mi equipo** se va directo al modelo local.

## Imágenes y pantalla
```mermaid
flowchart LR
  I[Imagen o captura] --> Z[Ampliar si es pequeña] --> O[OCR en tres pasadas: original, letras claras, letras oscuras] --> F[Juntar líneas y párrafos] --> T[Traducir] --> S[Superponer cajas]
```

## Aplicación de escritorio
- `Ctrl+Alt+T`: copia la selección, muestra la ventana, traduce y devuelve el portapapeles.
- `Ctrl+Alt+O`: oculta la ventana, captura la pantalla principal, lee y traduce.
- Motor: caché LRU de 500, peticiones idénticas compartidas y límite por motor
  (Google: 20 de ráfaga y 5 por segundo; MyMemory: 5 y 1). Máximo 5000 caracteres.
- Si los servicios fallan, la ventana usa el modelo local.
