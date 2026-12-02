import { eventBus } from './core/events';
import { telemetryStore } from './core/store';
import { WidgetManager } from './widgets/factory';
import { BackgroundManager } from './background/manager';
import type { LayoutConfig, SettingsConfig, TelemetryUpdate, TelemetryStatus } from './types/telemetry';
import { invoke } from '@tauri-apps/api/core';

class SensorPanel {
  private widgetManager: WidgetManager;
  private backgroundManager: BackgroundManager;
  private statusBanner: HTMLElement;
  private statusText: HTMLElement;
  private initialized = false;

  constructor() {
    const widgetContainer = document.getElementById('widget-container')!;
    const bgLayer = document.getElementById('background-layer')!;
    const overlayLayer = document.getElementById('overlay-layer')!;
    
    this.statusBanner = document.getElementById('status-banner')!;
    this.statusText = document.getElementById('status-text')!;

    this.widgetManager = new WidgetManager(widgetContainer);
    this.backgroundManager = new BackgroundManager(bgLayer, overlayLayer);
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;
    
    console.log('Initializing SensorPanel...');
    
    // Initialize event bus for Tauri communication
    try {
      await eventBus.initialize();
      console.log('Event bus initialized');
    } catch (e) {
      console.warn('Event bus init failed (expected in browser):', e);
    }
    
    // Subscribe to telemetry updates
    eventBus.onTelemetryUpdate((data: TelemetryUpdate) => {
      telemetryStore.update(data);
      this.updateStatusBanner(data.status);
    });

    eventBus.onStatusChange((status: TelemetryStatus) => {
      telemetryStore.setStatus(status);
      this.updateStatusBanner(status.connected ? 'connected' : 'disconnected');
    });

    // Apply default config first
    this.applyDefaultConfig();
    
    // Then try to load saved settings
    try {
      const settings = await this.loadSettings();
      const layout = await this.loadLayout();
      this.applySettings(settings);
      this.applyLayout(layout);
      console.log('Loaded saved config');
    } catch (e) {
      console.warn('Could not load saved config, using defaults:', e);
    }

    // Start render loop
    this.widgetManager.startRenderLoop();
    this.initialized = true;
    
    console.log('SensorPanel initialized successfully');
  }

  private async loadSettings(): Promise<SettingsConfig> {
    try {
      return await invoke<SettingsConfig>('load_settings');
    } catch {
      return this.getDefaultSettings();
    }
  }

  private async loadLayout(): Promise<LayoutConfig> {
    try {
      return await invoke<LayoutConfig>('load_layout');
    } catch {
      return this.getDefaultLayout();
    }
  }

  private applyLayout(layout: LayoutConfig): void {
    this.widgetManager.loadLayout(layout.widgets);
  }

  private applySettings(settings: SettingsConfig): void {
    this.backgroundManager.setBackground(settings.background);
    this.backgroundManager.setOverlay(settings.overlay);
  }

  private applyDefaultConfig(): void {
    // Default animated particle background
    this.backgroundManager.setBackground({
      type: 'particles',
      color: '#0a0a1a',
      tint: '#00ccff',
      opacity: 0.6,
      playbackSpeed: 1,
    });

    // Subtle vignette overlay
    this.backgroundManager.setOverlay({
      enabled: true,
      type: 'vignette',
      opacity: 0.4,
      blur: 0,
    });

    // Load default layout with example widgets
    this.widgetManager.loadLayout(this.getDefaultLayout().widgets);
  }

  private getDefaultSettings(): SettingsConfig {
    return {
      pollInterval: 500,
      useMockData: false,
      background: {
        type: 'particles',
        color: '#0a0a1a',
        tint: '#00ccff',
        opacity: 0.6,
        playbackSpeed: 1,
      },
      overlay: {
        enabled: true,
        type: 'vignette',
        opacity: 0.4,
        blur: 0,
      },
      windowState: {
        width: 800,
        height: 480,
        alwaysOnTop: true,
        frameless: true,
      },
    };
  }

  private getDefaultLayout(): LayoutConfig {
    return {
      version: 1,
      name: 'Default',
      width: 800,
      height: 480,
      widgets: [
        // CPU Temperature gauge
        {
          id: 'cpu-temp',
          type: 'gauge',
          x: 20,
          y: 20,
          width: 160,
          height: 160,
          sensorPath: '0/0', // Will be mapped to actual sensor
          label: 'CPU',
          unit: '°C',
          min: 0,
          max: 100,
          thresholds: { warning: 70, critical: 85 },
          style: {
            colorPrimary: '#00ccff',
            colorSecondary: '#004466',
            colorWarning: '#ffaa00',
            colorCritical: '#ff4444',
            showMinMax: true,
          },
        },
        // GPU Temperature gauge
        {
          id: 'gpu-temp',
          type: 'gauge',
          x: 200,
          y: 20,
          width: 160,
          height: 160,
          sensorPath: '1/0',
          label: 'GPU',
          unit: '°C',
          min: 0,
          max: 100,
          thresholds: { warning: 75, critical: 90 },
          style: {
            colorPrimary: '#ff6600',
            colorSecondary: '#442200',
            colorWarning: '#ffaa00',
            colorCritical: '#ff4444',
            showMinMax: true,
          },
        },
        // CPU Usage graph
        {
          id: 'cpu-usage',
          type: 'graph',
          x: 380,
          y: 20,
          width: 400,
          height: 120,
          sensorPath: '0/1',
          label: 'CPU Usage',
          unit: '%',
          min: 0,
          max: 100,
          style: {
            colorPrimary: '#00ff88',
            graphHistory: 30,
          },
        },
        // RAM Usage bar
        {
          id: 'ram-usage',
          type: 'bar',
          x: 380,
          y: 150,
          width: 400,
          height: 30,
          sensorPath: '2/0',
          label: 'RAM',
          unit: '%',
          min: 0,
          max: 100,
          thresholds: { warning: 80, critical: 95 },
          style: {
            colorPrimary: '#aa66ff',
          },
        },
        // CPU Clock text
        {
          id: 'cpu-clock',
          type: 'text',
          x: 20,
          y: 200,
          width: 160,
          height: 60,
          sensorPath: '0/2',
          label: 'CPU Clock',
          unit: 'MHz',
          style: {
            fontSize: 28,
            colorPrimary: '#00ccff',
          },
        },
        // GPU Clock text
        {
          id: 'gpu-clock',
          type: 'text',
          x: 200,
          y: 200,
          width: 160,
          height: 60,
          sensorPath: '1/1',
          label: 'GPU Clock',
          unit: 'MHz',
          style: {
            fontSize: 28,
            colorPrimary: '#ff6600',
          },
        },
        // GPU Memory graph
        {
          id: 'gpu-mem',
          type: 'graph',
          x: 380,
          y: 200,
          width: 400,
          height: 100,
          sensorPath: '1/2',
          label: 'GPU Memory',
          unit: 'MB',
          min: 0,
          max: 8192,
          style: {
            colorPrimary: '#ff6600',
            graphHistory: 30,
          },
        },
        // Fan speed bars
        {
          id: 'fan-cpu',
          type: 'bar',
          x: 20,
          y: 280,
          width: 160,
          height: 25,
          sensorPath: '3/0',
          label: 'CPU Fan',
          unit: 'RPM',
          min: 0,
          max: 3000,
          style: { colorPrimary: '#00ccff' },
        },
        {
          id: 'fan-gpu',
          type: 'bar',
          x: 200,
          y: 280,
          width: 160,
          height: 25,
          sensorPath: '3/1',
          label: 'GPU Fan',
          unit: 'RPM',
          min: 0,
          max: 3000,
          style: { colorPrimary: '#ff6600' },
        },
        // Power consumption
        {
          id: 'power-cpu',
          type: 'text',
          x: 20,
          y: 320,
          width: 160,
          height: 50,
          sensorPath: '4/0',
          label: 'CPU Power',
          unit: 'W',
          style: { fontSize: 24, colorPrimary: '#ffcc00' },
        },
        {
          id: 'power-gpu',
          type: 'text',
          x: 200,
          y: 320,
          width: 160,
          height: 50,
          sensorPath: '4/1',
          label: 'GPU Power',
          unit: 'W',
          style: { fontSize: 24, colorPrimary: '#ffcc00' },
        },
      ],
    };
  }

  private updateStatusBanner(status: string): void {
    this.statusBanner.classList.remove('connected', 'disconnected', 'error', 'hidden');
    
    switch (status) {
      case 'connected':
      case 'mock':
        // Hide after brief display on connect
        this.statusText.textContent = status === 'mock' ? 'Mock Mode' : 'Connected';
        this.statusBanner.classList.add('connected');
        setTimeout(() => this.statusBanner.classList.add('hidden'), 2000);
        break;
      case 'disconnected':
        this.statusText.textContent = 'HWiNFO64 not detected';
        this.statusBanner.classList.add('disconnected');
        break;
      default:
        this.statusBanner.classList.add('hidden');
    }
  }

  destroy(): void {
    this.widgetManager.destroy();
    this.backgroundManager.destroy();
    eventBus.destroy();
  }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', async () => {
  const app = new SensorPanel();
  await app.initialize();
  
  // Expose for debugging
  (window as unknown as { sensorPanel: SensorPanel }).sensorPanel = app;
});
