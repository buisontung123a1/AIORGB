mod hwinfo;
mod settings;
mod telemetry;

use settings::{LayoutConfig, SettingsConfig};
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, WindowEvent,
};

#[tauri::command]
fn load_settings(app_handle: AppHandle) -> Result<SettingsConfig, String> {
    settings::load_settings(&app_handle)
}

#[tauri::command]
fn save_settings(app_handle: AppHandle, settings: SettingsConfig) -> Result<(), String> {
    settings::save_settings(&app_handle, &settings)
}

#[tauri::command]
fn load_layout(app_handle: AppHandle) -> Result<LayoutConfig, String> {
    settings::load_layout(&app_handle)
}

#[tauri::command]
fn save_layout(app_handle: AppHandle, layout: LayoutConfig) -> Result<(), String> {
    settings::save_layout(&app_handle, &layout)
}

#[tauri::command]
fn set_poll_interval(app_handle: AppHandle, interval_ms: u32) {
    telemetry::set_poll_interval(&app_handle, interval_ms);
}

#[tauri::command]
fn set_mock_mode(app_handle: AppHandle, enabled: bool) {
    telemetry::set_mock_mode(&app_handle, enabled);
}

#[tauri::command]
fn get_all_sensors(app_handle: AppHandle) -> Result<Vec<hwinfo::Sensor>, String> {
    telemetry::get_all_sensors(&app_handle)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .setup(|app| {
            // Setup logging in debug mode
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Debug)
                        .build(),
                )?;
            }

            // Build tray icon menu
            let show_item = MenuItem::with_id(app, "show", "Show Panel", true, None::<&str>)?;
            let settings_item = MenuItem::with_id(app, "settings", "Settings", true, None::<&str>)?;
            let mock_item = MenuItem::with_id(app, "mock", "Toggle Mock Mode", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;

            let menu = Menu::with_items(app, &[&show_item, &settings_item, &mock_item, &quit_item])?;

            // Create tray icon
            let _tray = TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .menu(&menu)
                .menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                    "settings" => {
                        let _ = app.emit("open-settings", ());
                    }
                    "mock" => {
                        telemetry::toggle_mock_mode(app);
                    }
                    "quit" => {
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        let app = tray.app_handle();
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                })
                .build(app)?;

            // Make window transparent and frameless
            if let Some(window) = app.get_webview_window("main") {
                // For true transparency on Windows
                #[cfg(target_os = "windows")]
                {
                    use tauri::WebviewWindowBuilder;
                    // Window is already configured in tauri.conf.json
                }

                // Handle window close to minimize to tray instead
                let window_clone = window.clone();
                window.on_window_event(move |event| {
                    if let WindowEvent::CloseRequested { api, .. } = event {
                        api.prevent_close();
                        let _ = window_clone.hide();
                    }
                });
            }

            // Start telemetry polling
            telemetry::start_polling(app.handle().clone());

            log::info!("HWiNFO Panel started");
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            load_settings,
            save_settings,
            load_layout,
            save_layout,
            set_poll_interval,
            set_mock_mode,
            get_all_sensors,
        ])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
