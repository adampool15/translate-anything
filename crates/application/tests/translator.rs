mod support;

use std::sync::Arc;
use std::time::Duration;

use nomas_application::{EngineSlot, Policy, TokenBucket, TranslateError, Translator};
use nomas_domain::{Language, Locality, SourceLanguage, TranslationRequest};
use support::{FakeClock, FakeEngine, request};

fn slot(engine: &Arc<FakeEngine>, capacity: u32) -> EngineSlot {
    let limiter = TokenBucket::new(capacity, 1.0, Arc::new(FakeClock::new()));
    EngineSlot::new(engine.clone(), limiter)
}

fn translator(engines: &[&Arc<FakeEngine>]) -> Translator {
    Translator::new(engines.iter().map(|e| slot(e, 100)).collect(), 16)
}

fn cloud(id: &'static str) -> Arc<FakeEngine> {
    Arc::new(FakeEngine::new(id, Locality::Cloud))
}

#[tokio::test]
async fn second_identical_request_uses_the_cache() {
    let engine = cloud("a");
    let translator = translator(&[&engine]);

    for _ in 0..2 {
        let result = translator
            .translate(&request("hi"), Policy::AllowCloud)
            .await;
        assert_eq!(result.unwrap().text, "a:hi");
    }
    assert_eq!(engine.calls(), 1);
}

#[tokio::test]
async fn concurrent_identical_requests_call_the_engine_once() {
    let engine = cloud("a");
    let translator = translator(&[&engine]);
    let hi = request("hi");

    let (first, second) = tokio::join!(
        translator.translate(&hi, Policy::AllowCloud),
        translator.translate(&hi, Policy::AllowCloud),
    );

    assert_eq!(first.unwrap(), second.unwrap());
    assert_eq!(engine.calls(), 1);
}

#[tokio::test]
async fn falls_back_to_the_next_engine() {
    let broken = Arc::new(FakeEngine::failing("a", Locality::Cloud, 1));
    let healthy = cloud("b");
    let translator = translator(&[&broken, &healthy]);

    let result = translator
        .translate(&request("hi"), Policy::AllowCloud)
        .await;

    assert_eq!(result.unwrap().engine, "b");
}

#[tokio::test]
async fn failures_are_not_cached() {
    let flaky = Arc::new(FakeEngine::failing("a", Locality::Cloud, 1));
    let translator = translator(&[&flaky]);
    let hi = request("hi");

    let first = translator.translate(&hi, Policy::AllowCloud).await;
    let second = translator.translate(&hi, Policy::AllowCloud).await;

    assert_eq!(first, Err(TranslateError::AllEnginesFailed));
    assert!(second.is_ok());
}

#[tokio::test]
async fn local_only_never_calls_the_cloud() {
    let engine = cloud("a");
    let translator = translator(&[&engine]);

    let result = translator
        .translate(&request("hi"), Policy::LocalOnly)
        .await;

    assert_eq!(result, Err(TranslateError::NoEngineAllowed));
    assert_eq!(engine.calls(), 0);
}

#[tokio::test]
async fn local_only_request_does_not_join_a_cloud_call() {
    let engine = cloud("a");
    let translator = translator(&[&engine]);
    let hi = request("hi");

    let (_, local) = tokio::join!(
        translator.translate(&hi, Policy::AllowCloud),
        translator.translate(&hi, Policy::LocalOnly),
    );

    assert_eq!(local, Err(TranslateError::NoEngineAllowed));
}

#[tokio::test]
async fn reports_the_wait_when_every_engine_is_rate_limited() {
    let engine = cloud("a");
    let translator = Translator::new(vec![slot(&engine, 1)], 16);
    translator
        .translate(&request("one"), Policy::AllowCloud)
        .await
        .unwrap();

    let result = translator
        .translate(&request("two"), Policy::AllowCloud)
        .await;

    let retry_after = Duration::from_secs(1);
    assert_eq!(result, Err(TranslateError::RateLimited { retry_after }));
}

#[tokio::test]
async fn same_source_and_target_needs_no_engine() {
    let engine = cloud("a");
    let translator = translator(&[&engine]);
    let es = Language::parse("es").unwrap();
    let source = SourceLanguage::Fixed(es.clone());
    let same = TranslationRequest::new("hola", source, es).unwrap();

    let result = translator.translate(&same, Policy::AllowCloud).await;

    assert_eq!(result.unwrap().text, "hola");
    assert_eq!(engine.calls(), 0);
}
