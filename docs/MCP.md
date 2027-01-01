# Agentes de IA (MCP)

La aplicación es también un servidor MCP por entrada y salida estándar. No abre puertos.
Ofrece una herramienta: `translate` (`text`, `target` opcional, por defecto `es`).

Configuración en Windows (cambia `TU_USUARIO`):

```json
{
  "mcpServers": {
    "translate-anything": {
      "command": "C:\\Users\\TU_USUARIO\\AppData\\Local\\Translate Anything\\translate-anything.exe",
      "args": ["--mcp"]
    }
  }
}
```

Claude Code: `claude mcp add translate-anything -- "RUTA\translate-anything.exe" --mcp`

Sirve para cualquier agente compatible con MCP. El texto se traduce con Google o MyMemory,
así que sale de tu equipo. El agente usa la aplicación; la aplicación no usa tu suscripción
del agente.
