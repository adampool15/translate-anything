use crate::DomainError;

/// A language tag such as `es` or `pt-BR`.
/// Strict on purpose: the value ends up in engine URLs.
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub struct Language(String);

impl Language {
    pub fn parse(tag: &str) -> Result<Self, DomainError> {
        let (primary, region) = match tag.split_once('-') {
            Some((primary, region)) => (primary, Some(region)),
            None => (tag, None),
        };
        if !is_alpha(primary, 2..=3) {
            return Err(DomainError::InvalidLanguage);
        }
        let primary = primary.to_ascii_lowercase();
        match region {
            None => Ok(Self(primary)),
            Some(region) if is_alpha(region, 2..=2) => {
                Ok(Self(format!("{primary}-{}", region.to_ascii_uppercase())))
            }
            Some(_) => Err(DomainError::InvalidLanguage),
        }
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

fn is_alpha(part: &str, length: std::ops::RangeInclusive<usize>) -> bool {
    length.contains(&part.len()) && part.bytes().all(|b| b.is_ascii_alphabetic())
}

#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub enum SourceLanguage {
    Auto,
    Fixed(Language),
}
