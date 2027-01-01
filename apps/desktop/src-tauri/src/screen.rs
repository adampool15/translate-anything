//! A picture of the main screen, as a data URL the window can read.

use std::io::Cursor;

use base64::Engine as _;
use base64::engine::general_purpose::STANDARD;
use image::ImageFormat;
use xcap::Monitor;

pub fn capture() -> Option<String> {
    let monitors = Monitor::all().ok()?;
    let primary = monitors
        .iter()
        .position(|m| m.is_primary().unwrap_or(false));
    let shot = monitors.get(primary.unwrap_or(0))?.capture_image().ok()?;
    let mut png = Cursor::new(Vec::new());
    shot.write_to(&mut png, ImageFormat::Png).ok()?;
    let encoded = STANDARD.encode(png.into_inner());
    Some(format!("data:image/png;base64,{encoded}"))
}
