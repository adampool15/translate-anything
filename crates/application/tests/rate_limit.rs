mod support;

use std::sync::Arc;
use std::time::Duration;

use nomas_application::TokenBucket;
use support::FakeClock;

#[test]
fn exhausts_capacity_and_reports_the_wait() {
    let clock = Arc::new(FakeClock::new());
    let bucket = TokenBucket::new(2, 1.0, clock);

    assert!(bucket.try_acquire().is_ok());
    assert!(bucket.try_acquire().is_ok());
    assert_eq!(bucket.try_acquire(), Err(Duration::from_secs(1)));
}

#[test]
fn refills_without_exceeding_capacity() {
    let clock = Arc::new(FakeClock::new());
    let bucket = TokenBucket::new(2, 1.0, clock.clone());
    bucket.try_acquire().unwrap();
    bucket.try_acquire().unwrap();

    clock.advance(Duration::from_secs(3600));

    assert!(bucket.try_acquire().is_ok());
    assert!(bucket.try_acquire().is_ok());
    assert!(bucket.try_acquire().is_err());
}
