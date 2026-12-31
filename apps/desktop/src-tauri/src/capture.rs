//! Reads the selection of any program by copying it, without losing the clipboard.

use std::thread::sleep;
use std::time::Duration;

/// What the operating system offers. Faked in tests.
pub trait Desktop {
    type Saved;

    /// Empties the clipboard and returns what it held.
    fn take_clipboard(&mut self) -> Self::Saved;
    fn restore_clipboard(&mut self, saved: Self::Saved);
    fn clipboard_text(&mut self) -> Option<String>;
    fn press_copy(&mut self);
}

const ATTEMPTS: u32 = 20;

pub fn capture_selection<D: Desktop>(desktop: &mut D, pause: Duration) -> Option<String> {
    // Emptying first tells a new copy apart from what was already there.
    let saved = desktop.take_clipboard();
    desktop.press_copy();
    let mut selected = None;
    for _ in 0..ATTEMPTS {
        sleep(pause);
        selected = desktop
            .clipboard_text()
            .filter(|text| !text.trim().is_empty());
        if selected.is_some() {
            break;
        }
    }
    desktop.restore_clipboard(saved);
    selected.map(|text| text.trim().to_owned())
}
