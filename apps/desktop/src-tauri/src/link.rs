//! Lets the browser extension hand text to the app.

use std::io::Write;
use std::process::Command;

use ta_bridge::native;

/// The browser runs this: forward the text to the window and answer.
pub fn run_host(caller: &str) {
    if !native::allowed(caller) {
        return;
    }
    let sent = native::read_text(&mut std::io::stdin().lock()).is_some_and(|text| open(&text));
    let reply = format!("{{\"ok\":{sent}}}");
    let mut out = std::io::stdout().lock();
    let _ = out.write_all(&(reply.len() as u32).to_ne_bytes());
    let _ = out.write_all(reply.as_bytes());
    let _ = out.flush();
}

fn open(text: &str) -> bool {
    let Ok(program) = std::env::current_exe() else {
        return false;
    };
    let mut command = Command::new(program);
    command.args(["--text", text]);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        // The browser closes the host's whole job; the window has to survive it.
        const BREAKAWAY_FROM_JOB: u32 = 0x0100_0000;
        if command.creation_flags(BREAKAWAY_FROM_JOB).spawn().is_ok() {
            return true;
        }
        command.creation_flags(0);
    }
    command.spawn().is_ok()
}

/// Tells Chrome, Brave and Edge where the host is. Only Windows for now.
#[cfg(windows)]
pub fn register(folder: &std::path::Path) -> std::io::Result<()> {
    use winreg::RegKey;
    use winreg::enums::HKEY_CURRENT_USER;

    let program = std::env::current_exe()?;
    let manifest = folder.join("native-host.json");
    std::fs::create_dir_all(folder)?;
    std::fs::write(
        &manifest,
        native::manifest(&program.to_string_lossy()).to_string(),
    )?;
    let user = RegKey::predef(HKEY_CURRENT_USER);
    for browser in [
        r"Google\Chrome",
        r"BraveSoftware\Brave-Browser",
        r"Microsoft\Edge",
    ] {
        let key = format!(
            r"Software\{browser}\NativeMessagingHosts\{}",
            native::HOST_NAME
        );
        let (entry, _) = user.create_subkey(key)?;
        entry.set_value("", &manifest.to_string_lossy().as_ref())?;
    }
    Ok(())
}
