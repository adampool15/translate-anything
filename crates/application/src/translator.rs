use std::num::NonZeroUsize;
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};
use std::time::Duration;

use lru::LruCache;
use nomas_domain::{Locality, SourceLanguage, Translation, TranslationEngine, TranslationRequest};

use crate::TokenBucket;
use crate::single_flight::SingleFlight;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Policy {
    AllowCloud,
    LocalOnly,
}

impl Policy {
    fn allows(self, locality: Locality) -> bool {
        self == Policy::AllowCloud || locality == Locality::Local
    }
}

#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
pub enum TranslateError {
    #[error("no engine is allowed by the current policy")]
    NoEngineAllowed,
    #[error("rate limited, retry in {retry_after:?}")]
    RateLimited { retry_after: Duration },
    #[error("every engine failed")]
    AllEnginesFailed,
}

pub struct EngineSlot {
    engine: Arc<dyn TranslationEngine>,
    limiter: TokenBucket,
}

impl EngineSlot {
    pub fn new(engine: Arc<dyn TranslationEngine>, limiter: TokenBucket) -> Self {
        Self { engine, limiter }
    }
}

type Outcome = Result<Translation, TranslateError>;

pub struct Translator {
    slots: Vec<EngineSlot>,
    cache: Mutex<LruCache<TranslationRequest, Translation>>,
    flights: SingleFlight<(TranslationRequest, Policy), Outcome>,
}

impl Translator {
    /// Engines are tried in the given order.
    pub fn new(slots: Vec<EngineSlot>, cache_size: usize) -> Self {
        let size = NonZeroUsize::new(cache_size).unwrap_or(NonZeroUsize::MIN);
        Self {
            slots,
            cache: Mutex::new(LruCache::new(size)),
            flights: SingleFlight::new(),
        }
    }

    pub async fn translate(&self, request: &TranslationRequest, policy: Policy) -> Outcome {
        if matches!(request.source(), SourceLanguage::Fixed(s) if s == request.target()) {
            return Ok(Translation {
                text: request.text().to_owned(),
                detected_source: Some(request.target().clone()),
                engine: "none".to_owned(),
            });
        }
        if let Some(hit) = self.cache().get(request) {
            return Ok(hit.clone());
        }
        let key = (request.clone(), policy);
        self.flights
            .run(key, self.ask_engines(request, policy))
            .await
    }

    async fn ask_engines(&self, request: &TranslationRequest, policy: Policy) -> Outcome {
        let mut failed = false;
        let mut shortest_wait: Option<Duration> = None;
        let allowed = self
            .slots
            .iter()
            .filter(|slot| policy.allows(slot.engine.locality()));

        for slot in allowed {
            if let Err(wait) = slot.limiter.try_acquire() {
                shortest_wait = Some(shortest_wait.map_or(wait, |w| w.min(wait)));
                continue;
            }
            match slot.engine.translate(request).await {
                Ok(translation) => {
                    self.cache().put(request.clone(), translation.clone());
                    return Ok(translation);
                }
                Err(_) => failed = true,
            }
        }

        Err(match (failed, shortest_wait) {
            (true, _) => TranslateError::AllEnginesFailed,
            (false, Some(retry_after)) => TranslateError::RateLimited { retry_after },
            (false, None) => TranslateError::NoEngineAllowed,
        })
    }

    fn cache(&self) -> MutexGuard<'_, LruCache<TranslationRequest, Translation>> {
        self.cache.lock().unwrap_or_else(PoisonError::into_inner)
    }
}
