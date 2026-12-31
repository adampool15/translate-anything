use std::collections::HashMap;
use std::hash::Hash;
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};

use tokio::sync::OnceCell;

type Flights<K, V> = Mutex<HashMap<K, Arc<OnceCell<V>>>>;

/// Makes concurrent callers with the same key share one execution.
pub(crate) struct SingleFlight<K, V> {
    flights: Flights<K, V>,
}

impl<K: Clone + Eq + Hash, V: Clone> SingleFlight<K, V> {
    pub(crate) fn new() -> Self {
        Self {
            flights: Mutex::new(HashMap::new()),
        }
    }

    pub(crate) async fn run(&self, key: K, work: impl Future<Output = V>) -> V {
        let cell = lock(&self.flights).entry(key.clone()).or_default().clone();
        let _cleanup = Cleanup {
            flights: &self.flights,
            key,
            cell: cell.clone(),
        };
        cell.get_or_init(|| work).await.clone()
    }
}

fn lock<K, V>(flights: &Flights<K, V>) -> MutexGuard<'_, HashMap<K, Arc<OnceCell<V>>>> {
    flights.lock().unwrap_or_else(PoisonError::into_inner)
}

/// Removes a finished or abandoned flight, even if the caller is cancelled.
struct Cleanup<'a, K: Eq + Hash, V> {
    flights: &'a Flights<K, V>,
    key: K,
    cell: Arc<OnceCell<V>>,
}

impl<K: Eq + Hash, V> Drop for Cleanup<'_, K, V> {
    fn drop(&mut self) {
        let mut flights = lock(self.flights);
        let is_current = flights
            .get(&self.key)
            .is_some_and(|cell| Arc::ptr_eq(cell, &self.cell));
        // Two owners left means only the map and this guard: nobody is waiting.
        if is_current && (self.cell.initialized() || Arc::strong_count(&self.cell) == 2) {
            flights.remove(&self.key);
        }
    }
}
