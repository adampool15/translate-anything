#![allow(dead_code)] // Each test binary uses a different subset.

use std::sync::Mutex;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::{Duration, Instant};

use async_trait::async_trait;
use nomas_application::Clock;
use nomas_domain::{
    EngineError, Language, Locality, SourceLanguage, Translation, TranslationEngine,
    TranslationRequest,
};

pub struct FakeClock(Mutex<Instant>);

impl FakeClock {
    pub fn new() -> Self {
        Self(Mutex::new(Instant::now()))
    }

    pub fn advance(&self, by: Duration) {
        *self.0.lock().unwrap() += by;
    }
}

impl Clock for FakeClock {
    fn now(&self) -> Instant {
        *self.0.lock().unwrap()
    }
}

pub struct FakeEngine {
    id: &'static str,
    locality: Locality,
    failures_left: AtomicUsize,
    pub calls: AtomicUsize,
}

impl FakeEngine {
    pub fn new(id: &'static str, locality: Locality) -> Self {
        Self::failing(id, locality, 0)
    }

    pub fn failing(id: &'static str, locality: Locality, times: usize) -> Self {
        Self {
            id,
            locality,
            failures_left: AtomicUsize::new(times),
            calls: AtomicUsize::new(0),
        }
    }

    pub fn calls(&self) -> usize {
        self.calls.load(Ordering::SeqCst)
    }
}

#[async_trait]
impl TranslationEngine for FakeEngine {
    fn id(&self) -> &str {
        self.id
    }

    fn locality(&self) -> Locality {
        self.locality
    }

    async fn translate(&self, request: &TranslationRequest) -> Result<Translation, EngineError> {
        self.calls.fetch_add(1, Ordering::SeqCst);
        tokio::task::yield_now().await; // Lets concurrent callers overlap.
        let take = |left: usize| left.checked_sub(1);
        if self
            .failures_left
            .fetch_update(Ordering::SeqCst, Ordering::SeqCst, take)
            .is_ok()
        {
            return Err(EngineError::Unavailable);
        }
        Ok(Translation {
            text: format!("{}:{}", self.id, request.text()),
            detected_source: None,
            engine: self.id.to_owned(),
        })
    }
}

pub fn request(text: &str) -> TranslationRequest {
    let target = Language::parse("es").unwrap();
    TranslationRequest::new(text, SourceLanguage::Auto, target).unwrap()
}
