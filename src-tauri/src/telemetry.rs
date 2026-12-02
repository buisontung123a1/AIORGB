//! Telemetry polling engine with auto-reconnect and mock mode

use crate::hwinfo::{HWiNFOReader, MockDataGenerator, Sensor, TelemetryStatus, TelemetryUpdate};
use std::sync::{
    atomic::{AtomicBool, AtomicU32, Ordering},
    Arc, Mutex,
};
use tauri::{AppHandle, Emitter, Manager};

// Global state for the polling thread
static POLL_INTERVAL_MS: AtomicU32 = AtomicU32::new(500);
static USE_MOCK: AtomicBool = AtomicBool::new(false);
static RUNNING: AtomicBool = AtomicBool::new(false);

// Store latest sensor data for queries
static LATEST_SENSORS: std::sync::OnceLock<Arc<Mutex<Vec<Sensor>>>> = std::sync::OnceLock::new();

fn get_latest_sensors() -> &'static Arc<Mutex<Vec<Sensor>>> {
    LATEST_SENSORS.get_or_init(|| Arc::new(Mutex::new(Vec::new())))
}

pub fn start_polling(app_handle: AppHandle) {
    if RUNNING.swap(true, Ordering::SeqCst) {
        return; // Already running
    }

    std::thread::spawn(move || {
        let mut reader = HWiNFOReader::new();
        let mut mock_gen = MockDataGenerator::new();
        let mut reconnect_attempts = 0;
        let max_reconnect_delay_ms = 5000u64;

        // Try initial connection
        let mut connected = reader.connect().is_ok();

        loop {
            if !RUNNING.load(Ordering::SeqCst) {
                break;
            }

            let interval = POLL_INTERVAL_MS.load(Ordering::SeqCst);
            let use_mock = USE_MOCK.load(Ordering::SeqCst);

            let update: TelemetryUpdate = if use_mock {
                // Use mock data
                mock_gen.generate()
            } else if connected {
                // Try to read from HWiNFO
                match reader.read_telemetry() {
                    Ok(data) => {
                        reconnect_attempts = 0;
                        data
                    }
                    Err(e) => {
                        log::warn!("Failed to read telemetry: {}", e);
                        connected = false;
                        TelemetryUpdate {
                            timestamp: now_millis(),
                            status: TelemetryStatus::Disconnected,
                            poll_interval_ms: interval,
                            sensors: Vec::new(),
                        }
                    }
                }
            } else {
                // Not connected, try to reconnect with backoff
                reconnect_attempts += 1;
                let backoff = std::cmp::min(
                    1000 * reconnect_attempts as u64,
                    max_reconnect_delay_ms,
                );

                if reconnect_attempts % 5 == 1 {
                    // Try to connect periodically
                    if reader.connect().is_ok() {
                        connected = true;
                        reconnect_attempts = 0;
                        log::info!("Reconnected to HWiNFO shared memory");
                        continue;
                    }
                }

                std::thread::sleep(std::time::Duration::from_millis(backoff));

                TelemetryUpdate {
                    timestamp: now_millis(),
                    status: TelemetryStatus::Disconnected,
                    poll_interval_ms: interval,
                    sensors: Vec::new(),
                }
            };

            // Store latest sensor data
            if let Ok(mut sensors) = get_latest_sensors().lock() {
                *sensors = update.sensors.clone();
            }

            // Emit to frontend
            if let Err(e) = app_handle.emit("telemetry-update", &update) {
                log::error!("Failed to emit telemetry update: {}", e);
            }

            // Sleep for poll interval
            std::thread::sleep(std::time::Duration::from_millis(interval as u64));
        }

        reader.disconnect();
        log::info!("Telemetry polling stopped");
    });
}

pub fn stop_polling() {
    RUNNING.store(false, Ordering::SeqCst);
}

pub fn set_poll_interval(_app_handle: &AppHandle, interval_ms: u32) {
    let clamped = interval_ms.clamp(100, 5000);
    POLL_INTERVAL_MS.store(clamped, Ordering::SeqCst);
    log::info!("Poll interval set to {}ms", clamped);
}

pub fn set_mock_mode(_app_handle: &AppHandle, enabled: bool) {
    USE_MOCK.store(enabled, Ordering::SeqCst);
    log::info!("Mock mode {}", if enabled { "enabled" } else { "disabled" });
}

pub fn toggle_mock_mode(_app_handle: &AppHandle) {
    let current = USE_MOCK.load(Ordering::SeqCst);
    USE_MOCK.store(!current, Ordering::SeqCst);
    log::info!("Mock mode toggled to {}", !current);
}

pub fn get_all_sensors(_app_handle: &AppHandle) -> Result<Vec<Sensor>, String> {
    get_latest_sensors()
        .lock()
        .map(|s| s.clone())
        .map_err(|e| e.to_string())
}

fn now_millis() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64
}
