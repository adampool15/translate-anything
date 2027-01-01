use async_trait::async_trait;
use tr_domain::{EngineError, Locality, Translation, TranslationEngine, TranslationRequest};

use crate::http;

/// Documented free API used as a backup. Small daily quota and 500 bytes per request.
pub struct MyMemoryEngine {
    base: String,
    client: reqwest::Client,
}

const MAX_BYTES: usize = 500;

impl MyMemoryEngine {
    pub fn at(base: impl Into<String>) -> Self {
        Self {
            base: base.into(),
            client: http::client(),
        }
    }
}

impl Default for MyMemoryEngine {
    fn default() -> Self {
        Self::at("https://api.mymemory.translated.net")
    }
}

#[async_trait]
impl TranslationEngine for MyMemoryEngine {
    fn id(&self) -> &str {
        "mymemory"
    }

    fn locality(&self) -> Locality {
        Locality::Cloud
    }

    async fn translate(&self, request: &TranslationRequest) -> Result<Translation, EngineError> {
        if request.text().len() > MAX_BYTES {
            return Err(EngineError::Rejected);
        }
        let pair = format!("autodetect|{}", request.target().as_str());
        let query = [("q", request.text()), ("langpair", pair.as_str())];
        let body = http::json(self.client.get(format!("{}/get", self.base)).query(&query)).await?;
        let ok = body["responseStatus"].as_i64() == Some(200);
        let text = body["responseData"]["translatedText"]
            .as_str()
            .filter(|_| ok)
            .ok_or(EngineError::Rejected)?;
        Ok(http::translation(text.to_owned(), self.id()))
    }
}
