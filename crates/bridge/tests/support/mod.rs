use std::sync::Arc;

use async_trait::async_trait;
use ta_application::{EngineSlot, SystemClock, TokenBucket, Translator};
use ta_domain::{EngineError, Locality, Translation, TranslationEngine, TranslationRequest};

struct Upper(bool);

#[async_trait]
impl TranslationEngine for Upper {
    fn id(&self) -> &str {
        "upper"
    }
    fn locality(&self) -> Locality {
        Locality::Cloud
    }
    async fn translate(&self, request: &TranslationRequest) -> Result<Translation, EngineError> {
        if !self.0 {
            return Err(EngineError::Rejected);
        }
        Ok(Translation {
            text: request.text().to_uppercase(),
            detected_source: None,
            engine: "upper".into(),
        })
    }
}

pub fn translator(works: bool) -> Translator {
    let limiter = TokenBucket::new(5, 1.0, Arc::new(SystemClock));
    Translator::new(vec![EngineSlot::new(Arc::new(Upper(works)), limiter)], 10)
}
