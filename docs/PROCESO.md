# Cómo se construyó

```mermaid
flowchart LR
  N[Necesidad] --> S[SDD: especificación] --> P[Plan u ODD por función] --> T[TDD: prueba que falla] --> C[Código] --> V[Verificación] --> CI[CI en GitHub] --> R[Versión publicada] --> U[Uso real y ajustes]
  U --> P
```

1. **SDD.** La [especificación](superpowers/specs/2026-12-31-traducelo-design.md) manda ante cualquier duda.
2. **ODD (Organic Driven Development).** Lo pequeño se hace y se verifica. Lo grande lleva un documento en `odd/tasks/` con alcance y evidencia.
3. **TDD.** Primero la prueba que falla y después el código.
4. **Reglas.** Máximo 200 líneas por archivo de código, puertos pequeños (SOLID) y sin funciones duplicadas.
5. **Verificación.** `cargo test`, `cargo clippy` sin avisos, `cargo audit`, pruebas de la extensión en Chrome y de la ventana.
6. **Publicación.** Al subir a `main`, GitHub Actions compila Windows, macOS y Linux y crea la versión si no existe.

El código se escribió con ayuda de Claude. De los proyectos revisados no se copió código.
