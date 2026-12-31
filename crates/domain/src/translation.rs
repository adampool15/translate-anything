use std::fmt;

use crate::{DomainError, Language, SourceLanguage};

pub const MAX_TEXT_CHARS: usize = 5000;

#[derive(Clone, PartialEq, Eq, Hash)]
pub struct TranslationRequest {
    text: String,
    source: SourceLanguage,
    target: Language,
}

impl TranslationRequest {
    pub fn new(text: &str, source: SourceLanguage, target: Language) -> Result<Self, DomainError> {
        if text.trim().is_empty() {
            return Err(DomainError::EmptyText);
        }
        if text.chars().count() > MAX_TEXT_CHARS {
            return Err(DomainError::TextTooLong);
        }
        Ok(Self {
            text: text.to_owned(),
            source,
            target,
        })
    }

    pub fn text(&self) -> &str {
        &self.text
    }

    pub fn source(&self) -> &SourceLanguage {
        &self.source
    }

    pub fn target(&self) -> &Language {
        &self.target
    }
}

// Manual so that logging a request can never leak what the user read.
impl fmt::Debug for TranslationRequest {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("TranslationRequest")
            .field("chars", &self.text.chars().count())
            .field("source", &self.source)
            .field("target", &self.target)
            .finish()
    }
}

#[derive(Clone, PartialEq, Eq)]
pub struct Translation {
    pub text: String,
    pub detected_source: Option<Language>,
    pub engine: String,
}

impl fmt::Debug for Translation {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("Translation")
            .field("chars", &self.text.chars().count())
            .field("engine", &self.engine)
            .finish()
    }
}
