use std::sync::{Arc, Mutex, PoisonError};
use std::time::{Duration, Instant};

pub trait Clock: Send + Sync {
    fn now(&self) -> Instant;
}

pub struct SystemClock;

impl Clock for SystemClock {
    fn now(&self) -> Instant {
        Instant::now()
    }
}

struct State {
    tokens: f64,
    updated_at: Instant,
}

/// Protects free engines from bursts, such as translating a whole page.
pub struct TokenBucket {
    capacity: f64,
    per_second: f64,
    clock: Arc<dyn Clock>,
    state: Mutex<State>,
}

impl TokenBucket {
    /// `per_second` must be positive.
    pub fn new(capacity: u32, per_second: f64, clock: Arc<dyn Clock>) -> Self {
        assert!(per_second > 0.0, "refill rate must be positive");
        let state = State {
            tokens: f64::from(capacity),
            updated_at: clock.now(),
        };
        Self {
            capacity: f64::from(capacity),
            per_second,
            clock,
            state: Mutex::new(state),
        }
    }

    /// Takes one token, or returns how long until one is available.
    pub fn try_acquire(&self) -> Result<(), Duration> {
        let mut state = self.state.lock().unwrap_or_else(PoisonError::into_inner);
        let now = self.clock.now();
        let elapsed = now.duration_since(state.updated_at).as_secs_f64();
        state.tokens = (state.tokens + elapsed * self.per_second).min(self.capacity);
        state.updated_at = now;
        if state.tokens >= 1.0 {
            state.tokens -= 1.0;
            return Ok(());
        }
        let missing = 1.0 - state.tokens;
        Err(Duration::from_secs_f64(missing / self.per_second))
    }
}
