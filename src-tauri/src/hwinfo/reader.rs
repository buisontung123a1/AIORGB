//! HWiNFO64 Shared Memory reader using windows-rs

use super::types::*;
use std::ptr;

#[cfg(windows)]
use windows::{
    core::PCWSTR,
    Win32::{
        Foundation::{CloseHandle, HANDLE},
        System::Memory::{
            MapViewOfFile, OpenFileMappingW, UnmapViewOfFile, FILE_MAP_READ,
        },
    },
};

pub struct HWiNFOReader {
    #[cfg(windows)]
    map_handle: Option<HANDLE>,
    #[cfg(windows)]
    map_view: Option<*const u8>,
    last_error: Option<String>,
}

impl HWiNFOReader {
    pub fn new() -> Self {
        Self {
            #[cfg(windows)]
            map_handle: None,
            #[cfg(windows)]
            map_view: None,
            last_error: None,
        }
    }

    /// Attempt to connect to HWiNFO shared memory
    #[cfg(windows)]
    pub fn connect(&mut self) -> Result<(), String> {
        // Close any existing connection
        self.disconnect();

        // Convert shared memory name to wide string
        let name: Vec<u16> = HWINFO_SHARED_MEM_NAME
            .encode_utf16()
            .chain(std::iter::once(0))
            .collect();

        unsafe {
            // Open the file mapping
            let handle = OpenFileMappingW(FILE_MAP_READ.0, false, PCWSTR(name.as_ptr()));

            match handle {
                Ok(h) => {
                    self.map_handle = Some(h);

                    // Map view of the file
                    let view = MapViewOfFile(h, FILE_MAP_READ, 0, 0, 0);

                    if view.Value.is_null() {
                        self.disconnect();
                        let err = "Failed to map view of HWiNFO shared memory".to_string();
                        self.last_error = Some(err.clone());
                        return Err(err);
                    }

                    self.map_view = Some(view.Value as *const u8);
                    self.last_error = None;
                    log::info!("Connected to HWiNFO shared memory");
                    Ok(())
                }
                Err(e) => {
                    let err = format!(
                        "HWiNFO64 shared memory not available. Ensure HWiNFO64 is running with 'Enable Shared Memory Support' enabled. Error: {}",
                        e
                    );
                    self.last_error = Some(err.clone());
                    Err(err)
                }
            }
        }
    }

    #[cfg(not(windows))]
    pub fn connect(&mut self) -> Result<(), String> {
        Err("HWiNFO shared memory is only available on Windows".to_string())
    }

    /// Disconnect and clean up resources
    #[cfg(windows)]
    pub fn disconnect(&mut self) {
        unsafe {
            if let Some(view) = self.map_view.take() {
                let _ = UnmapViewOfFile(windows::Win32::System::Memory::MEMORY_MAPPED_VIEW_ADDRESS {
                    Value: view as *mut _,
                });
            }

            if let Some(handle) = self.map_handle.take() {
                let _ = CloseHandle(handle);
            }
        }
    }

    #[cfg(not(windows))]
    pub fn disconnect(&mut self) {}

    /// Check if connected
    pub fn is_connected(&self) -> bool {
        #[cfg(windows)]
        {
            self.map_view.is_some()
        }
        #[cfg(not(windows))]
        {
            false
        }
    }

    /// Read all telemetry data
    #[cfg(windows)]
    pub fn read_telemetry(&self) -> Result<TelemetryUpdate, String> {
        let view = self.map_view.ok_or("Not connected to HWiNFO shared memory")?;

        unsafe {
            // Read header
            let header = ptr::read_unaligned(view as *const HWiNFOSharedMemHeader);

            // Validate signature "HWiS"
            if header.signature != 0x53695748 {
                return Err("Invalid HWiNFO shared memory signature".to_string());
            }

            let sensor_count = header.sensor_count as usize;
            let reading_count = header.reading_count as usize;

            // Read sensors
            let sensor_base = view.add(header.sensor_section_offset as usize);
            let sensor_size = header.sensor_section_size as usize;

            let mut sensors: Vec<Sensor> = Vec::with_capacity(sensor_count);

            for i in 0..sensor_count {
                let sensor_ptr = sensor_base.add(i * sensor_size);
                let sensor_elem = ptr::read_unaligned(sensor_ptr as *const HWiNFOSensorElement);

                sensors.push(Sensor {
                    id: sensor_elem.sensor_id,
                    instance_id: sensor_elem.sensor_inst,
                    name_original: sensor_elem.name_original(),
                    name_user: sensor_elem.name_user(),
                    readings: Vec::new(),
                });
            }

            // Read readings and assign to sensors
            let reading_base = view.add(header.reading_section_offset as usize);
            let reading_size = header.reading_section_size as usize;

            for i in 0..reading_count {
                let reading_ptr = reading_base.add(i * reading_size);
                let reading_elem = ptr::read_unaligned(reading_ptr as *const HWiNFOReadingElement);

                let sensor_index = reading_elem.sensor_index as usize;
                if sensor_index < sensors.len() {
                    let sensor_id = sensors[sensor_index].id;
                    sensors[sensor_index].readings.push(SensorReading {
                        id: reading_elem.reading_id,
                        sensor_id,
                        reading_type: SensorReadingType::from(reading_elem.reading_type),
                        label_original: reading_elem.label_original(),
                        label_user: reading_elem.label_user(),
                        unit: reading_elem.unit(),
                        value: reading_elem.value,
                        value_min: reading_elem.value_min,
                        value_max: reading_elem.value_max,
                        value_avg: reading_elem.value_avg,
                    });
                }
            }

            Ok(TelemetryUpdate {
                timestamp: std::time::SystemTime::now()
                    .duration_since(std::time::UNIX_EPOCH)
                    .unwrap_or_default()
                    .as_millis() as u64,
                status: TelemetryStatus::Connected,
                poll_interval_ms: 500,
                sensors,
            })
        }
    }

    #[cfg(not(windows))]
    pub fn read_telemetry(&self) -> Result<TelemetryUpdate, String> {
        Err("HWiNFO shared memory is only available on Windows".to_string())
    }

    pub fn last_error(&self) -> Option<&str> {
        self.last_error.as_deref()
    }
}

impl Drop for HWiNFOReader {
    fn drop(&mut self) {
        self.disconnect();
    }
}

impl Default for HWiNFOReader {
    fn default() -> Self {
        Self::new()
    }
}

// Safety: The pointers are only accessed from the same thread
unsafe impl Send for HWiNFOReader {}
