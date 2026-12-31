use std::time::Duration;

use translate_anything::capture::{Desktop, capture_selection};

#[derive(Default)]
struct Fake {
    clipboard: Option<String>,
    selection: Option<&'static str>,
}

impl Desktop for Fake {
    type Saved = Option<String>;

    fn take_clipboard(&mut self) -> Self::Saved {
        self.clipboard.take()
    }
    fn restore_clipboard(&mut self, saved: Self::Saved) {
        self.clipboard = saved;
    }
    fn clipboard_text(&mut self) -> Option<String> {
        self.clipboard.clone()
    }
    fn press_copy(&mut self) {
        if let Some(text) = self.selection {
            self.clipboard = Some(text.to_owned());
        }
    }
}

#[test]
fn returns_the_selection_and_gives_the_clipboard_back() {
    let mut desktop = Fake {
        clipboard: Some("mine".into()),
        selection: Some("  Hello  "),
    };

    let selected = capture_selection(&mut desktop, Duration::ZERO);

    assert_eq!(selected.as_deref(), Some("Hello"));
    assert_eq!(desktop.clipboard.as_deref(), Some("mine"));
}

#[test]
fn without_a_selection_the_old_clipboard_is_not_translated() {
    let mut desktop = Fake {
        clipboard: Some("a password".into()),
        selection: None,
    };

    assert_eq!(capture_selection(&mut desktop, Duration::ZERO), None);
    assert_eq!(desktop.clipboard.as_deref(), Some("a password"));
}
