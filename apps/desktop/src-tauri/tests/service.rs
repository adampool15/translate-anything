use std::sync::Arc;

use async_trait::async_trait;
use ta_application::{EngineSlot, SystemClock, TokenBucket, Translator};
use ta_domain::{EngineError, Locality, Translation, TranslationEngine, TranslationRequest};
use translate_anything::service::translate_with;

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

fn translator(works: bool) -> Translator {
    let limiter = TokenBucket::new(5, 1.0, Arc::new(SystemClock));
    Translator::new(vec![EngineSlot::new(Arc::new(Upper(works)), limiter)], 10)
}

#[tokio::test]
async fn translates_into_the_chosen_language() {
    let result = translate_with(&translator(true), "hello", "es").await;
    assert_eq!(result.as_deref(), Ok("HELLO"));
}

#[tokio::test]
async fn errors_are_explained_in_spanish() {
    let failed = translate_with(&translator(false), "hello", "es").await;
    assert_eq!(
        failed.unwrap_err(),
        "Los servicios en línea no respondieron."
    );
    let empty = translate_with(&translator(true), "  ", "es").await;
    assert_eq!(empty.unwrap_err(), "No hay texto para traducir.");
}
