use async_trait::async_trait;

use crate::{EngineError, Translation, TranslationRequest};

/// Where the text goes. Drives the offline and confidentiality policy.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Locality {
    Local,
    Cloud,
}

#[async_trait]
pub trait TranslationEngine: Send + Sync {
    fn id(&self) -> &str;
    fn locality(&self) -> Locality;
    async fn translate(&self, request: &TranslationRequest) -> Result<Translation, EngineError>;
}
