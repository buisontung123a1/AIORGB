//! Mock telemetry data generator for testing without HWiNFO64

use super::types::*;
use rand::Rng;

pub struct MockDataGenerator {
    base_cpu_temp: f64,
    base_gpu_temp: f64,
    base_cpu_usage: f64,
    base_gpu_usage: f64,
    tick: u64,
}

impl MockDataGenerator {
    pub fn new() -> Self {
        Self {
            base_cpu_temp: 45.0,
            base_gpu_temp: 40.0,
            base_cpu_usage: 25.0,
            base_gpu_usage: 15.0,
            tick: 0,
        }
    }

    pub fn generate(&mut self) -> TelemetryUpdate {
        let mut rng = rand::rng();
        self.tick += 1;

        // Simulate gradual temperature changes with some noise
        let time_factor = (self.tick as f64 * 0.05).sin() * 10.0;
        let mut noise = || rng.random_range(-2.0..2.0);

        // CPU temps fluctuate between 35-85°C
        let cpu_temp = (self.base_cpu_temp + time_factor + noise()).clamp(35.0, 95.0);
        self.base_cpu_temp = self.base_cpu_temp * 0.95 + cpu_temp * 0.05;

        // GPU temps fluctuate between 30-80°C  
        let gpu_temp = (self.base_gpu_temp + time_factor * 0.8 + noise()).clamp(30.0, 90.0);
        self.base_gpu_temp = self.base_gpu_temp * 0.95 + gpu_temp * 0.05;

        // CPU usage with spikes
        let cpu_spike = if rng.random_bool(0.1) { rng.random_range(20.0..40.0) } else { 0.0 };
        let cpu_usage = (self.base_cpu_usage + rng.random_range(-5.0..5.0) + cpu_spike).clamp(0.0, 100.0);
        self.base_cpu_usage = self.base_cpu_usage * 0.9 + cpu_usage * 0.1;

        // GPU usage
        let gpu_spike = if rng.random_bool(0.05) { rng.random_range(30.0..50.0) } else { 0.0 };
        let gpu_usage = (self.base_gpu_usage + rng.random_range(-3.0..3.0) + gpu_spike).clamp(0.0, 100.0);
        self.base_gpu_usage = self.base_gpu_usage * 0.9 + gpu_usage * 0.1;

        let timestamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis() as u64;

        TelemetryUpdate {
            timestamp,
            status: TelemetryStatus::Mock,
            poll_interval_ms: 500,
            sensors: vec![
                // CPU Sensor
                Sensor {
                    id: 0,
                    instance_id: 0,
                    name_original: "CPU [#0]".to_string(),
                    name_user: "CPU".to_string(),
                    readings: vec![
                        SensorReading {
                            id: 0,
                            sensor_id: 0,
                            reading_type: SensorReadingType::Temp,
                            label_original: "CPU Package".to_string(),
                            label_user: "CPU Temp".to_string(),
                            unit: "°C".to_string(),
                            value: cpu_temp,
                            value_min: 35.0,
                            value_max: (cpu_temp + 5.0).min(95.0),
                            value_avg: self.base_cpu_temp,
                        },
                        SensorReading {
                            id: 1,
                            sensor_id: 0,
                            reading_type: SensorReadingType::Usage,
                            label_original: "CPU Utilization".to_string(),
                            label_user: "CPU Usage".to_string(),
                            unit: "%".to_string(),
                            value: cpu_usage,
                            value_min: 0.0,
                            value_max: 100.0,
                            value_avg: self.base_cpu_usage,
                        },
                        SensorReading {
                            id: 2,
                            sensor_id: 0,
                            reading_type: SensorReadingType::Clock,
                            label_original: "Core Clock".to_string(),
                            label_user: "CPU Clock".to_string(),
                            unit: "MHz".to_string(),
                            value: 3600.0 + rng.random_range(-200.0..500.0),
                            value_min: 800.0,
                            value_max: 4500.0,
                            value_avg: 3800.0,
                        },
                    ],
                },
                // GPU Sensor
                Sensor {
                    id: 1,
                    instance_id: 0,
                    name_original: "GPU [#0]".to_string(),
                    name_user: "GPU".to_string(),
                    readings: vec![
                        SensorReading {
                            id: 0,
                            sensor_id: 1,
                            reading_type: SensorReadingType::Temp,
                            label_original: "GPU Temperature".to_string(),
                            label_user: "GPU Temp".to_string(),
                            unit: "°C".to_string(),
                            value: gpu_temp,
                            value_min: 30.0,
                            value_max: (gpu_temp + 5.0).min(90.0),
                            value_avg: self.base_gpu_temp,
                        },
                        SensorReading {
                            id: 1,
                            sensor_id: 1,
                            reading_type: SensorReadingType::Clock,
                            label_original: "GPU Core Clock".to_string(),
                            label_user: "GPU Clock".to_string(),
                            unit: "MHz".to_string(),
                            value: 1800.0 + rng.random_range(-100.0..300.0),
                            value_min: 300.0,
                            value_max: 2100.0,
                            value_avg: 1900.0,
                        },
                        SensorReading {
                            id: 2,
                            sensor_id: 1,
                            reading_type: SensorReadingType::Other,
                            label_original: "GPU Memory Used".to_string(),
                            label_user: "GPU VRAM".to_string(),
                            unit: "MB".to_string(),
                            value: 2048.0 + rng.random_range(-500.0..2000.0),
                            value_min: 512.0,
                            value_max: 8192.0,
                            value_avg: 3000.0,
                        },
                    ],
                },
                // Memory Sensor
                Sensor {
                    id: 2,
                    instance_id: 0,
                    name_original: "System Memory".to_string(),
                    name_user: "RAM".to_string(),
                    readings: vec![
                        SensorReading {
                            id: 0,
                            sensor_id: 2,
                            reading_type: SensorReadingType::Usage,
                            label_original: "Physical Memory Used".to_string(),
                            label_user: "RAM Usage".to_string(),
                            unit: "%".to_string(),
                            value: 45.0 + rng.random_range(-5.0..15.0),
                            value_min: 20.0,
                            value_max: 95.0,
                            value_avg: 55.0,
                        },
                    ],
                },
                // Fan Sensor
                Sensor {
                    id: 3,
                    instance_id: 0,
                    name_original: "System Fans".to_string(),
                    name_user: "Fans".to_string(),
                    readings: vec![
                        SensorReading {
                            id: 0,
                            sensor_id: 3,
                            reading_type: SensorReadingType::Fan,
                            label_original: "CPU Fan".to_string(),
                            label_user: "CPU Fan".to_string(),
                            unit: "RPM".to_string(),
                            value: 1200.0 + (cpu_temp - 45.0) * 20.0 + rng.random_range(-50.0..50.0),
                            value_min: 600.0,
                            value_max: 2500.0,
                            value_avg: 1400.0,
                        },
                        SensorReading {
                            id: 1,
                            sensor_id: 3,
                            reading_type: SensorReadingType::Fan,
                            label_original: "GPU Fan".to_string(),
                            label_user: "GPU Fan".to_string(),
                            unit: "RPM".to_string(),
                            value: 1000.0 + (gpu_temp - 40.0) * 15.0 + rng.random_range(-50.0..50.0),
                            value_min: 0.0,
                            value_max: 2200.0,
                            value_avg: 1200.0,
                        },
                    ],
                },
                // Power Sensor
                Sensor {
                    id: 4,
                    instance_id: 0,
                    name_original: "Power".to_string(),
                    name_user: "Power".to_string(),
                    readings: vec![
                        SensorReading {
                            id: 0,
                            sensor_id: 4,
                            reading_type: SensorReadingType::Power,
                            label_original: "CPU Package Power".to_string(),
                            label_user: "CPU Power".to_string(),
                            unit: "W".to_string(),
                            value: 35.0 + cpu_usage * 0.8 + rng.random_range(-5.0..5.0),
                            value_min: 10.0,
                            value_max: 125.0,
                            value_avg: 65.0,
                        },
                        SensorReading {
                            id: 1,
                            sensor_id: 4,
                            reading_type: SensorReadingType::Power,
                            label_original: "GPU Power".to_string(),
                            label_user: "GPU Power".to_string(),
                            unit: "W".to_string(),
                            value: 25.0 + gpu_usage * 1.5 + rng.random_range(-5.0..5.0),
                            value_min: 15.0,
                            value_max: 250.0,
                            value_avg: 80.0,
                        },
                    ],
                },
            ],
        }
    }
}

impl Default for MockDataGenerator {
    fn default() -> Self {
        Self::new()
    }
}
