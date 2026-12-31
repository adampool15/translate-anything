# Translate Anything

Especificación: `docs/superpowers/specs/2026-12-31-translate-anything-design.md`. Ante un conflicto, manda ella.

## Comandos
- `cargo test --workspace`
- `cargo clippy --workspace --all-targets -- -D warnings`
- `cargo fmt --all --check`
- `./scripts/check-file-length.sh`

- Aplicación (`apps/desktop`): `npm run prepare-ui && python3 e2e/test_ui.py`, y `cargo test` en `src-tauri`

## Reglas
- TDD: primero la prueba que falla.
- Máximo 200 líneas por archivo de código. Las pruebas van en `tests/`.
- `domain` no depende de infraestructura. `application` solo depende de `domain`.
- Antes de crear una función, busca si ya existe.
- Comentarios solo para explicar el porqué.
- Nunca registrar el texto del usuario ni guardar secretos en archivos.
- Código en inglés; documentación y textos de interfaz en español.
- El código tomado de otros proyectos conserva su aviso de licencia y se anota en `NOTICE`.

## Metodología ODD
- Cambio pequeño y claro: hacerlo y verificarlo.
- Cambio grande: crear antes `odd/tasks/<funcion>.md` y cerrarlo con evidencia.
- Extensión: `cd extension && npm test && python3 e2e/test_text.py && python3 e2e/test_images.py && python3 e2e/test_story.py`
- Motor local (descarga real de unos 110 MB): `python3 e2e/test_local_model.py`
