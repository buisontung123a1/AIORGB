//! HWiNFO64 Shared Memory SDK v2 structures
//! Matching the official HWiNFO_SENSORS_SHARED_MEM2 header layout

use serde::{Deserialize, Serialize};

/// Shared Memory name constant
pub const HWINFO_SHARED_MEM_NAME: &str = "Global\\HWiNFO_SENS_SM2";

/// Maximum sizes from SDK
pub const HWINFO_SENSORS_STRING_LEN: usize = 128;
pub const HWINFO_UNIT_STRING_LEN: usize = 16;

/// Reading types from SDK
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[repr(u32)]
pub enum SensorReadingType {
    None = 0,
    Temp = 1,
    Voltage = 2,
    Fan = 3,
    Current = 4,
    Power = 5,
    Clock = 6,
    Usage = 7,
    Other = 8,
}

impl From<u32> for SensorReadingType {
    fn from(value: u32) -> Self {
        match value {
            1 => SensorReadingType::Temp,
            2 => SensorReadingType::Voltage,
            3 => SensorReadingType::Fan,
            4 => SensorReadingType::Current,
            5 => SensorReadingType::Power,
            6 => SensorReadingType::Clock,
            7 => SensorReadingType::Usage,
            _ => SensorReadingType::Other,
        }
    }
}

/// HWiNFO_SENSORS_SHARED_MEM2 header structure
/// Must match exact binary layout with #[repr(C, packed)]
#[derive(Debug, Clone, Copy)]
#[repr(C, packed)]
pub struct HWiNFOSharedMemHeader {
    pub signature: u32,          // "HWiS" = 0x53695748
    pub version: u32,            // Version of shared memory layout
    pub revision: u32,           // Revision
    pub poll_time: i64,          // Polling time in ms (FILETIME-based)
    pub sensor_section_offset: u32,
    pub sensor_section_size: u32,
    pub sensor_count: u32,
    pub reading_section_offset: u32,
    pub reading_section_size: u32,
    pub reading_count: u32,
}

/// HWiNFO_SENSORS_SENSOR_ELEMENT structure
#[derive(Debug, Clone, Copy)]
#[repr(C, packed)]
pub struct HWiNFOSensorElement {
    pub sensor_id: u32,
    pub sensor_inst: u32,
    pub sensor_name_original: [u8; HWINFO_SENSORS_STRING_LEN],
    pub sensor_name_user: [u8; HWINFO_SENSORS_STRING_LEN],
}

/// HWiNFO_SENSORS_READING_ELEMENT structure
#[derive(Debug, Clone, Copy)]
#[repr(C, packed)]
pub struct HWiNFOReadingElement {
    pub reading_type: u32,
    pub sensor_index: u32,
    pub reading_id: u32,
    pub label_original: [u8; HWINFO_SENSORS_STRING_LEN],
    pub label_user: [u8; HWINFO_SENSORS_STRING_LEN],
    pub unit: [u8; HWINFO_UNIT_STRING_LEN],
    pub value: f64,
    pub value_min: f64,
    pub value_max: f64,
    pub value_avg: f64,
}

// Safe conversion helpers
impl HWiNFOSensorElement {
    pub fn name_original(&self) -> String {
        Self::bytes_to_string(&self.sensor_name_original)
    }

    pub fn name_user(&self) -> String {
        Self::bytes_to_string(&self.sensor_name_user)
    }

    fn bytes_to_string(bytes: &[u8]) -> String {
        let nul_pos = bytes.iter().position(|&b| b == 0).unwrap_or(bytes.len());
        String::from_utf8_lossy(&bytes[..nul_pos]).to_string()
    }
}

impl HWiNFOReadingElement {
    pub fn label_original(&self) -> String {
        Self::bytes_to_string(&self.label_original)
    }

    pub fn label_user(&self) -> String {
        Self::bytes_to_string(&self.label_user)
    }

    pub fn unit(&self) -> String {
        Self::bytes_to_string(&self.unit)
    }

    fn bytes_to_string(bytes: &[u8]) -> String {
        let nul_pos = bytes.iter().position(|&b| b == 0).unwrap_or(bytes.len());
        String::from_utf8_lossy(&bytes[..nul_pos]).to_string()
    }
}

// Serializable types for IPC with frontend
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SensorReading {
    pub id: u32,
    pub sensor_id: u32,
    pub reading_type: SensorReadingType,
    pub label_original: String,
    pub label_user: String,
    pub unit: String,
    pub value: f64,
    pub value_min: f64,
    pub value_max: f64,
    pub value_avg: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Sensor {
    pub id: u32,
    pub instance_id: u32,
    pub name_original: String,
    pub name_user: String,
    pub readings: Vec<SensorReading>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TelemetryUpdate {
    pub timestamp: u64,
    pub status: TelemetryStatus,
    pub poll_interval_ms: u32,
    pub sensors: Vec<Sensor>,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum TelemetryStatus {
    Connected,
    Disconnected,
    Mock,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StatusUpdate {
    pub connected: bool,
    pub source: String,
    pub hwinfo_version: Option<String>,
    pub last_update: u64,
}
