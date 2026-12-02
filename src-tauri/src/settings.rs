//! Settings and layout persistence

use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BackgroundConfig {
    #[serde(rename = "type")]
    pub bg_type: String,
    pub color: Option<String>,
    pub gradient_colors: Option<Vec<String>>,
    pub gradient_angle: Option<f32>,
    pub media_path: Option<String>,
    pub opacity: Option<f32>,
    pub playback_speed: Option<f32>,
    pub tint: Option<String>,
    pub blur: Option<f32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OverlayConfig {
    pub enabled: bool,
    #[serde(rename = "type")]
    pub overlay_type: String,
    pub color: Option<String>,
    pub opacity: Option<f32>,
    pub blur: Option<f32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WindowState {
    pub x: Option<i32>,
    pub y: Option<i32>,
    pub width: u32,
    pub height: u32,
    pub always_on_top: bool,
    pub frameless: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SettingsConfig {
    pub poll_interval: u32,
    pub use_mock_data: bool,
    pub background: BackgroundConfig,
    pub overlay: OverlayConfig,
    pub window_state: WindowState,
}

impl Default for SettingsConfig {
    fn default() -> Self {
        Self {
            poll_interval: 500,
            use_mock_data: false,
            background: BackgroundConfig {
                bg_type: "particles".to_string(),
                color: Some("#0a0a1a".to_string()),
                gradient_colors: None,
                gradient_angle: None,
                media_path: None,
                opacity: Some(0.6),
                playback_speed: Some(1.0),
                tint: Some("#00ccff".to_string()),
                blur: None,
            },
            overlay: OverlayConfig {
                enabled: true,
                overlay_type: "vignette".to_string(),
                color: None,
                opacity: Some(0.4),
                blur: None,
            },
            window_state: WindowState {
                x: None,
                y: None,
                width: 800,
                height: 480,
                always_on_top: true,
                frameless: true,
            },
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WidgetStyle {
    pub color_primary: Option<String>,
    pub color_secondary: Option<String>,
    pub color_warning: Option<String>,
    pub color_critical: Option<String>,
    pub font_size: Option<u32>,
    pub show_label: Option<bool>,
    pub show_value: Option<bool>,
    pub show_min_max: Option<bool>,
    pub arc_width: Option<f32>,
    pub graph_history: Option<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WidgetThresholds {
    pub warning: f64,
    pub critical: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WidgetConfig {
    pub id: String,
    #[serde(rename = "type")]
    pub widget_type: String,
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
    pub sensor_path: Option<String>,
    pub label: Option<String>,
    pub unit: Option<String>,
    pub min: Option<f64>,
    pub max: Option<f64>,
    pub thresholds: Option<WidgetThresholds>,
    pub style: Option<WidgetStyle>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LayoutConfig {
    pub version: u32,
    pub name: String,
    pub width: u32,
    pub height: u32,
    pub widgets: Vec<WidgetConfig>,
}

impl Default for LayoutConfig {
    fn default() -> Self {
        Self {
            version: 1,
            name: "Default".to_string(),
            width: 800,
            height: 480,
            widgets: Vec::new(),
        }
    }
}

fn get_config_dir(app_handle: &AppHandle) -> Result<PathBuf, String> {
    app_handle
        .path()
        .app_config_dir()
        .map_err(|e| format!("Failed to get config directory: {}", e))
}

pub fn load_settings(app_handle: &AppHandle) -> Result<SettingsConfig, String> {
    let config_dir = get_config_dir(app_handle)?;
    let settings_path = config_dir.join("settings.json");

    if !settings_path.exists() {
        return Ok(SettingsConfig::default());
    }

    let content = fs::read_to_string(&settings_path)
        .map_err(|e| format!("Failed to read settings: {}", e))?;

    serde_json::from_str(&content).map_err(|e| format!("Failed to parse settings: {}", e))
}

pub fn save_settings(app_handle: &AppHandle, settings: &SettingsConfig) -> Result<(), String> {
    let config_dir = get_config_dir(app_handle)?;
    fs::create_dir_all(&config_dir)
        .map_err(|e| format!("Failed to create config directory: {}", e))?;

    let settings_path = config_dir.join("settings.json");
    let content = serde_json::to_string_pretty(settings)
        .map_err(|e| format!("Failed to serialize settings: {}", e))?;

    fs::write(&settings_path, content).map_err(|e| format!("Failed to write settings: {}", e))
}

pub fn load_layout(app_handle: &AppHandle) -> Result<LayoutConfig, String> {
    let config_dir = get_config_dir(app_handle)?;
    let layout_path = config_dir.join("layout.json");

    if !layout_path.exists() {
        return Ok(LayoutConfig::default());
    }

    let content =
        fs::read_to_string(&layout_path).map_err(|e| format!("Failed to read layout: {}", e))?;

    serde_json::from_str(&content).map_err(|e| format!("Failed to parse layout: {}", e))
}

pub fn save_layout(app_handle: &AppHandle, layout: &LayoutConfig) -> Result<(), String> {
    let config_dir = get_config_dir(app_handle)?;
    fs::create_dir_all(&config_dir)
        .map_err(|e| format!("Failed to create config directory: {}", e))?;

    let layout_path = config_dir.join("layout.json");
    let content = serde_json::to_string_pretty(layout)
        .map_err(|e| format!("Failed to serialize layout: {}", e))?;

    fs::write(&layout_path, content).map_err(|e| format!("Failed to write layout: {}", e))
}
