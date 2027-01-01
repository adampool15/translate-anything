//! Lets other programs use the translator: AI agents (MCP) and the browser extension.

pub mod mcp;
pub mod native;
mod service;

pub use service::{online_translator, translate_with};
