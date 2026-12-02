# HWiNFO Panel

A lightweight, high-performance Windows desktop hardware monitoring dashboard using **Tauri v2** (Rust backend + Vanilla TypeScript frontend). Reads real-time telemetry directly from HWiNFO64 Shared Memory.

![HWiNFO Panel](docs/screenshot.png)

## Features

- **Real-time Hardware Monitoring**: Reads telemetry from HWiNFO64 shared memory (CPU/GPU temps, usage, clocks, power, fans)
- **Fluid 60fps UI**: Canvas-based gauges and graphs with smooth animations
- **Animated Backgrounds**: Wallpaper Engine-style particle effects, video, and image backgrounds
- **Glassmorphism Design**: Modern UI with blur effects and glowing accents
- **Customizable Layout**: Drag-and-drop widget positioning (coming soon)
- **Lightweight**: Minimal memory footprint, no React/Vue overhead
- **System Tray**: Runs in background, click to show/hide

## Requirements

- Windows 10/11 (x64)
- [HWiNFO64](https://www.hwinfo.com/) with "Shared Memory Support" enabled
- Node.js 18+ (for building)
- Rust 1.70+ (for building)
- Visual Studio Build Tools with C++ workload

## Quick Start

### Option 1: One-Click Setup (Recommended)

```powershell
# Clone the repo
git clone https://github.com/buisontung123a1/AIORGB.git
cd AIORGB

# Run setup script (installs Node.js, Rust, VS Build Tools)
.\scripts\setup.bat

# Build the app
.\scripts\build.bat
```

### Option 2: Manual Setup

1. **Install Prerequisites:**
   ```powershell
   # Node.js
   winget install OpenJS.NodeJS.LTS
   
   # Rust
   winget install Rustlang.Rustup
   
   # VS Build Tools with C++ workload
   winget install Microsoft.VisualStudio.2022.BuildTools
   # Then run VS Installer and add "Desktop development with C++"
   ```

2. **Install HWiNFO64** and enable Shared Memory:
   - Download from https://www.hwinfo.com/
   - Open HWiNFO64 → Settings → General/User Interface
   - Check "Enable Shared Memory Support"

3. **Build:**
   ```powershell
   cd AIORGB
   npm install
   npm run tauri dev    # Development mode
   npm run tauri build  # Production build
   ```

### Build Scripts

| Script | Description |
|--------|-------------|
| `scripts\setup.bat` | Install all prerequisites automatically |
| `scripts\build.bat` | Build debug version |
| `scripts\build-release.bat` | Build optimized release version |

PowerShell options:
```powershell
.\scripts\build.ps1 -Install      # Install prerequisites
.\scripts\build.ps1               # Debug build
.\scripts\build.ps1 -Release      # Release build  
.\scripts\build.ps1 -FrontendOnly # Build frontend only
```

### Windows Defender Note

Windows Defender may flag Rust build scripts as false positives. Add exclusions for:
- `<project>\src-tauri\target`
- `%USERPROFILE%\.cargo`
- `%USERPROFILE%\.rustup`

## Configuration

Settings are stored in `%APPDATA%\com.hwinfo.panel\`:

### settings.json
```json
{
  "pollInterval": 500,
  "useMockData": false,
  "background": {
    "type": "particles",
    "color": "#0a0a1a",
    "tint": "#00ccff",
    "opacity": 0.6
  },
  "overlay": {
    "enabled": true,
    "type": "vignette",
    "opacity": 0.4
  }
}
```

### layout.json
Widget positions and configurations are stored here.

## Architecture

```
hwinfo-panel/
├── src/                    # TypeScript frontend
│   ├── main.ts            # Entry point
│   ├── core/              # Event bus, telemetry store
│   ├── widgets/           # Canvas-based widgets (gauge, graph, bar, text)
│   ├── background/        # Animated background system
│   ├── styles/            # CSS with glassmorphism
│   └── types/             # TypeScript interfaces
├── src-tauri/             # Rust backend
│   ├── src/
│   │   ├── lib.rs        # Tauri setup, commands, tray
│   │   ├── hwinfo/       # HWiNFO64 shared memory reader
│   │   ├── telemetry.rs  # Polling engine with auto-reconnect
│   │   └── settings.rs   # Config persistence
│   └── Cargo.toml
├── index.html
├── vite.config.ts
└── package.json
```

## HWiNFO64 Integration

The app reads from `Global\HWiNFO_SENS_SM2` shared memory, matching the official SDK v2 structures:

- `HWiNFO_SENSORS_SHARED_MEM2` header
- `HWiNFO_SENSORS_SENSOR_ELEMENT` for sensors
- `HWiNFO_SENSORS_READING_ELEMENT` for readings

If HWiNFO64 isn't running, the app shows a status banner and auto-reconnects when available.

## Mock Mode

For testing without HWiNFO64:
- Right-click tray icon → "Toggle Mock Mode"
- Or press `M` while focused on the panel

## Widget Types

| Type | Description |
|------|-------------|
| `gauge` | Arc gauge with glow effects, min/max indicators |
| `graph` | Rolling line graph with gradient fill |
| `bar` | Horizontal/vertical progress bar |
| `text` | Large numeric display with label |

## Development

```powershell
# Run in dev mode (auto-reload)
npm run tauri dev

# Build release
npm run tauri build

# Frontend only (TypeScript check)
npm run build
```

## License

MIT

## Credits

- [Tauri](https://tauri.app/) - Desktop app framework
- [HWiNFO](https://www.hwinfo.com/) - Hardware monitoring
- Inspired by AIDA64 SensorPanel
