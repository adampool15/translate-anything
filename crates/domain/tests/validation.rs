use nomas_domain::{DomainError, Language, MAX_TEXT_CHARS, SourceLanguage, TranslationRequest};

fn es() -> Language {
    Language::parse("es").unwrap()
}

#[test]
fn language_normalizes_case() {
    assert_eq!(Language::parse("ES").unwrap().as_str(), "es");
    assert_eq!(Language::parse("pt-br").unwrap().as_str(), "pt-BR");
}

#[test]
fn language_rejects_invalid_tags() {
    for tag in [
        "", "e", "english", "es_PE", "es-", "es-PERU", "12", "es&x=1",
    ] {
        assert_eq!(
            Language::parse(tag),
            Err(DomainError::InvalidLanguage),
            "{tag}"
        );
    }
}

#[test]
fn request_rejects_blank_text() {
    let result = TranslationRequest::new(" \n\t ", SourceLanguage::Auto, es());
    assert_eq!(result.unwrap_err(), DomainError::EmptyText);
}

#[test]
fn request_limit_counts_characters_not_bytes() {
    let at_limit = "ñ".repeat(MAX_TEXT_CHARS);
    assert!(TranslationRequest::new(&at_limit, SourceLanguage::Auto, es()).is_ok());

    let over = "ñ".repeat(MAX_TEXT_CHARS + 1);
    let result = TranslationRequest::new(&over, SourceLanguage::Auto, es());
    assert_eq!(result.unwrap_err(), DomainError::TextTooLong);
}

#[test]
fn request_debug_output_hides_user_text() {
    let request = TranslationRequest::new("secret", SourceLanguage::Auto, es()).unwrap();
    assert!(!format!("{request:?}").contains("secret"));
}
