//! Domain types and ports. No infrastructure belongs here.

mod engine;
mod error;
mod language;
mod translation;

pub use engine::{Locality, TranslationEngine};
pub use error::{DomainError, EngineError};
pub use language::{Language, SourceLanguage};
pub use translation::{MAX_TEXT_CHARS, Translation, TranslationRequest};
