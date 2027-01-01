//! Chrome native messaging: a 4 byte length followed by JSON.

use std::io::Read;

use serde_json::{Value, json};
use ta_domain::MAX_TEXT_CHARS;

pub const HOST_NAME: &str = "io.github.adampool15.translateanything";
/// Derived from the `key` in the extension's manifest.
pub const EXTENSION_ID: &str = "mjfodabnobkjdkmgklakakbiaipbkfko";

const MAX_MESSAGE: u32 = 64 * 1024;

fn origin() -> String {
    format!("chrome-extension://{EXTENSION_ID}/")
}

pub fn allowed(caller: &str) -> bool {
    caller == origin()
}

/// The file that tells the browser which program to start and who may start it.
pub fn manifest(program: &str) -> Value {
    json!({
        "name": HOST_NAME,
        "description": "Translate Anything",
        "path": program,
        "type": "stdio",
        "allowed_origins": [origin()]
    })
}

pub fn read_text(input: &mut impl Read) -> Option<String> {
    let mut length = [0; 4];
    input.read_exact(&mut length).ok()?;
    let length = u32::from_ne_bytes(length);
    if length > MAX_MESSAGE {
        return None;
    }
    let mut body = vec![0; length as usize];
    input.read_exact(&mut body).ok()?;
    let message: Value = serde_json::from_slice(&body).ok()?;
    let text = message["text"].as_str()?;
    (text.chars().count() <= MAX_TEXT_CHARS && !text.trim().is_empty()).then(|| text.to_owned())
}
