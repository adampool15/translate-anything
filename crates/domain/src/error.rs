/// Invalid input. Messages never include the user's text.
#[derive(Debug, Clone, Copy, PartialEq, Eq, thiserror::Error)]
pub enum DomainError {
    #[error("invalid language tag")]
    InvalidLanguage,
    #[error("there is no text to translate")]
    EmptyText,
    #[error("text exceeds the maximum length")]
    TextTooLong,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, thiserror::Error)]
pub enum EngineError {
    #[error("the engine is unavailable")]
    Unavailable,
    #[error("the engine rejected the request")]
    Rejected,
}
