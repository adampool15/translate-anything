use async_trait::async_trait;
use serde_json::Value;
use tr_domain::{EngineError, Locality, Translation, TranslationEngine, TranslationRequest};

use crate::http;

/// Free endpoint without a key. It is unofficial, so it may rate-limit or change.
pub struct GoogleEngine {
    base: String,
    client: reqwest::Client,
}

impl GoogleEngine {
    pub fn at(base: impl Into<String>) -> Self {
        Self {
            base: base.into(),
            client: http::client(),
        }
    }
}

impl Default for GoogleEngine {
    fn default() -> Self {
        Self::at("https://translate.googleapis.com")
    }
}

fn joined_segments(body: &Value) -> Option<String> {
    let segments = body.get(0)?.as_array()?;
    Some(segments.iter().filter_map(|s| s.get(0)?.as_str()).collect())
}

#[async_trait]
impl TranslationEngine for GoogleEngine {
    fn id(&self) -> &str {
        "google"
    }

    fn locality(&self) -> Locality {
        Locality::Cloud
    }

    async fn translate(&self, request: &TranslationRequest) -> Result<Translation, EngineError> {
        // POST keeps long texts out of the URL and out of proxy logs.
        let form = [("q", request.text())];
        let url = format!("{}/translate_a/single", self.base);
        let query = [
            ("client", "gtx"),
            ("sl", "auto"),
            ("tl", request.target().as_str()),
            ("dt", "t"),
        ];
        let body = http::json(self.client.post(url).query(&query).form(&form)).await?;
        let text = joined_segments(&body).ok_or(EngineError::Rejected)?;
        Ok(http::translation(text, self.id()))
    }
}
