//! `--mcp`: answers an AI agent over stdin and stdout until it hangs up.

use std::io::{BufRead, Write};

use tr_bridge::{mcp, online_translator};

pub fn serve() {
    let translator = online_translator();
    let mut out = std::io::stdout().lock();
    for line in std::io::stdin().lock().lines() {
        let Ok(line) = line else { break };
        let reply = tauri::async_runtime::block_on(mcp::answer(&translator, &line));
        if let Some(reply) = reply
            && writeln!(out, "{reply}").and_then(|()| out.flush()).is_err()
        {
            break;
        }
    }
}
