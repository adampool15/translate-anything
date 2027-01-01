//! Model Context Protocol over stdio: one JSON-RPC message per line.

use serde_json::{Value, json};
use ta_application::Translator;

use crate::translate_with;

fn tool() -> Value {
    json!({
        "name": "translate",
        "description": "Translate text. The source language is detected.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "text": {"type": "string", "description": "Up to 5000 characters"},
                "target": {"type": "string", "description": "Language tag, default es"}
            },
            "required": ["text"]
        }
    })
}

async fn call(translator: &Translator, params: &Value) -> Result<Value, (i64, &'static str)> {
    if params["name"] != "translate" {
        return Err((-32602, "unknown tool"));
    }
    let text = params["arguments"]["text"].as_str().unwrap_or_default();
    let target = params["arguments"]["target"].as_str().unwrap_or("es");
    let (answer, failed) = match translate_with(translator, text, target).await {
        Ok(translated) => (translated, false),
        Err(reason) => (reason, true),
    };
    Ok(json!({"content": [{"type": "text", "text": answer}], "isError": failed}))
}

/// The reply to one line, or nothing when the line is a notification.
pub async fn answer(translator: &Translator, line: &str) -> Option<String> {
    let Ok(request) = serde_json::from_str::<Value>(line) else {
        let error = json!({"code": -32700, "message": "parse error"});
        return Some(json!({"jsonrpc": "2.0", "id": null, "error": error}).to_string());
    };
    let id = request.get("id")?.clone();
    let params = &request["params"];
    let result = match request["method"].as_str() {
        Some("initialize") => Ok(json!({
            "protocolVersion": params["protocolVersion"].as_str().unwrap_or("2025-06-18"),
            "capabilities": {"tools": {}},
            "serverInfo": {"name": "translate-anything", "version": env!("CARGO_PKG_VERSION")}
        })),
        Some("ping") => Ok(json!({})),
        Some("tools/list") => Ok(json!({"tools": [tool()]})),
        Some("tools/call") => call(translator, params).await,
        _ => Err((-32601, "method not found")),
    };
    let reply = match result {
        Ok(result) => json!({"jsonrpc": "2.0", "id": id, "result": result}),
        Err((code, message)) => {
            json!({"jsonrpc": "2.0", "id": id, "error": {"code": code, "message": message}})
        }
    };
    Some(reply.to_string())
}
