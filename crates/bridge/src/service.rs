//! The translation use case as the window sees it.

use std::sync::Arc;

use tr_application::{EngineSlot, Policy, SystemClock, TokenBucket, TranslateError, Translator};
use tr_domain::{Language, SourceLanguage, TranslationRequest};
use tr_engines::{GoogleEngine, MyMemoryEngine};

pub fn online_translator() -> Translator {
    let bucket = |capacity, rate| TokenBucket::new(capacity, rate, Arc::new(SystemClock));
    let slots = vec![
        EngineSlot::new(Arc::new(GoogleEngine::default()), bucket(20, 5.0)),
        EngineSlot::new(Arc::new(MyMemoryEngine::default()), bucket(5, 1.0)),
    ];
    Translator::new(slots, 500)
}

pub async fn translate_with(
    translator: &Translator,
    text: &str,
    target: &str,
) -> Result<String, String> {
    let target = Language::parse(target).map_err(|_| "Idioma no válido.")?;
    let request =
        TranslationRequest::new(text, SourceLanguage::Auto, target).map_err(
            |error| match error {
                tr_domain::DomainError::EmptyText => "No hay texto para traducir.",
                tr_domain::DomainError::TextTooLong => "El texto supera los 5000 caracteres.",
                tr_domain::DomainError::InvalidLanguage => "Idioma no válido.",
            },
        )?;
    match translator.translate(&request, Policy::AllowCloud).await {
        Ok(translation) => Ok(translation.text),
        Err(TranslateError::RateLimited { .. }) => {
            Err("Demasiadas peticiones; espera unos segundos.".to_owned())
        }
        Err(_) => Err("Los servicios en línea no respondieron.".to_owned()),
    }
}
