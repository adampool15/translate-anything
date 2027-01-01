//! The real clipboard and keyboard.

use std::sync::{Mutex, PoisonError};
use std::time::Duration;

use arboard::{Clipboard, ImageData};
use enigo::{Direction, Enigo, Key, Keyboard, Settings};
use translate_anything::capture::{Desktop, capture_selection};

pub enum Saved {
    Text(String),
    Image(ImageData<'static>),
    Nothing,
}

struct System<'a> {
    clipboard: &'a mut Clipboard,
    keyboard: Enigo,
}

impl Desktop for System<'_> {
    type Saved = Saved;

    fn take_clipboard(&mut self) -> Saved {
        let saved = match self.clipboard.get_text() {
            Ok(text) => Saved::Text(text),
            Err(_) => self
                .clipboard
                .get_image()
                .map_or(Saved::Nothing, Saved::Image),
        };
        let _ = self.clipboard.clear();
        saved
    }

    fn restore_clipboard(&mut self, saved: Saved) {
        let _ = match saved {
            Saved::Text(text) => self.clipboard.set_text(text),
            Saved::Image(image) => self.clipboard.set_image(image),
            Saved::Nothing => self.clipboard.clear(),
        };
    }

    fn clipboard_text(&mut self) -> Option<String> {
        self.clipboard.get_text().ok()
    }

    fn press_copy(&mut self) {
        // The shortcut's own keys may still be down and would turn Ctrl+C into something else.
        for key in [Key::Alt, Key::Shift] {
            let _ = self.keyboard.key(key, Direction::Release);
        }
        #[cfg(windows)]
        let (modifier, c) = (Key::Control, Key::C);
        #[cfg(target_os = "macos")]
        let (modifier, c) = (Key::Meta, Key::Other(8)); // the C key code, whatever the layout
        #[cfg(all(not(windows), not(target_os = "macos")))]
        let (modifier, c) = (Key::Control, Key::Unicode('c'));
        let _ = self.keyboard.key(modifier, Direction::Press);
        let _ = self.keyboard.key(c, Direction::Click);
        let _ = self.keyboard.key(modifier, Direction::Release);
    }
}

// Linux keeps clipboard contents only while their owner lives, so one is kept for good.
static CLIPBOARD: Mutex<Option<Clipboard>> = Mutex::new(None);

pub fn selected_text() -> Option<String> {
    let mut kept = CLIPBOARD.lock().unwrap_or_else(PoisonError::into_inner);
    if kept.is_none() {
        *kept = Clipboard::new().ok();
    }
    let mut system = System {
        clipboard: kept.as_mut()?,
        keyboard: Enigo::new(&Settings::default()).ok()?,
    };
    capture_selection(&mut system, Duration::from_millis(25))
}
