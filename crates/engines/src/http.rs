use std::time::Duration;

use serde_json::Value;
use tr_domain::{EngineError, Translation};

pub(crate) fn client() -> reqwest::Client {
    reqwest::Client::builder()
        .timeout(Duration::from_secs(10))
        .build()
        .unwrap_or_default()
}

/// Sends a request and decodes its JSON body. Errors never carry the user's text.
pub(crate) async fn json(request: reqwest::RequestBuilder) -> Result<Value, EngineError> {
    let response = request.send().await.map_err(|_| EngineError::Unavailable)?;
    if !response.status().is_success() {
        return Err(EngineError::Rejected);
    }
    response.json().await.map_err(|_| EngineError::Rejected)
}

pub(crate) fn translation(text: String, engine: &str) -> Translation {
    Translation {
        text,
        detected_source: None,
        engine: engine.to_owned(),
    }
}
