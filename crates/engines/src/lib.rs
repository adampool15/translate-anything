//! Online translation engines behind the domain port.

mod google;
mod http;
mod mymemory;

pub use google::GoogleEngine;
pub use mymemory::MyMemoryEngine;
