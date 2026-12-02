import { eventBus } from './core/events';
import { telemetryStore } from './core/store';
import { WidgetManager } from './widgets/factory';
import { BackgroundManager } from './background/manager';
import type { WidgetConfig, TelemetryUpdate, TelemetryStatus } from './types/telemetry';

class SensorPanel {
  private widgetManager: WidgetManager;
  private backgroundManager: BackgroundManager;
  private statusBanner: HTMLElement;
  private statusText: HTMLElement;
  private initialized = false;
  private layoutCreated = false;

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
      console.warn('Event bus init failed:', e);
    }
    
    // Subscribe to telemetry updates
    eventBus.onTelemetryUpdate((data: TelemetryUpdate) => {
      telemetryStore.update(data);
      this.updateStatusBanner(data.status);
      
      // Create layout on first data received
      if (!this.layoutCreated && data.sensors.length > 0) {
        this.createAutoLayout();
        this.layoutCreated = true;
      }
    });

    eventBus.onStatusChange((status: TelemetryStatus) => {
      telemetryStore.setStatus(status);
      this.updateStatusBanner(status.connected ? 'connected' : 'disconnected');
    });

    // Apply default background
    this.applyDefaultConfig();
    
    // Create initial layout (will show test widgets if no data yet)
    this.createAutoLayout();
    this.layoutCreated = true;

    // Start render loop
    this.widgetManager.startRenderLoop();
    this.initialized = true;
    
    console.log('SensorPanel initialized');
  }

  private applyDefaultConfig(): void {
    // Dark gradient background
    this.backgroundManager.setBackground({
      type: 'particles',
      color: '#0a0a1a',
      tint: '#00ccff',
      opacity: 0.4,
      playbackSpeed: 0.5,
    });

    // Subtle vignette overlay
    this.backgroundManager.setOverlay({
      enabled: true,
      type: 'vignette',
      opacity: 0.5,
      blur: 0,
    });
  }

  private createAutoLayout(): void {
    const sensors = telemetryStore.getAllSensors();
    console.log('Creating layout, sensors:', sensors);
    
    if (sensors.length === 0) {
      console.log('No sensors, creating test widgets');
      // Create test widgets to verify rendering works
      const testWidgets: WidgetConfig[] = [
        {
          id: 'test-1',
          type: 'gauge',
          x: 50,
          y: 80,
          width: 150,
          height: 150,
          label: 'CPU Temp',
          unit: '°C',
          min: 0,
          max: 100,
          thresholds: { warning: 70, critical: 85 },
          style: { colorPrimary: '#00ccff', showMinMax: true },
        },
        {
          id: 'test-2',
          type: 'gauge',
          x: 220,
          y: 80,
          width: 150,
          height: 150,
          label: 'GPU Temp',
          unit: '°C',
          min: 0,
          max: 100,
          thresholds: { warning: 75, critical: 90 },
          style: { colorPrimary: '#ff6600', showMinMax: true },
        },
        {
          id: 'test-3',
          type: 'text',
          x: 400,
          y: 100,
          width: 150,
          height: 80,
          label: 'CPU Clock',
          unit: 'MHz',
          style: { colorPrimary: '#00ff88', fontSize: 28 },
        },
        {
          id: 'test-4',
          type: 'bar',
          x: 50,
          y: 260,
          width: 300,
          height: 35,
          label: 'CPU Usage',
          unit: '%',
          min: 0,
          max: 100,
          style: { colorPrimary: '#aa66ff' },
        },
        {
          id: 'test-5',
          type: 'graph',
          x: 400,
          y: 200,
          width: 350,
          height: 120,
          label: 'History',
          unit: '%',
          min: 0,
          max: 100,
          style: { colorPrimary: '#00ccff', graphHistory: 30 },
        },
      ];
      this.widgetManager.loadLayout(testWidgets);
      return;
    }

    console.log(`Found ${sensors.length} sensors, creating widgets...`);

    const widgets: WidgetConfig[] = [];
    let x = 20;
    let y = 60; // Leave space for status banner

    // Priority sensors to show
    const priorities = ['CPU', 'GPU', 'Memory', 'Fan', 'Power', 'Temp'];
    const addedLabels = new Set<string>();

    for (const sensor of sensors) {
      for (const reading of sensor.readings) {
        const label = reading.labelUser || reading.labelOriginal;
        const unit = reading.unit;
        
        // Skip duplicates and less important sensors
        if (addedLabels.has(label)) continue;
        if (widgets.length >= 8) break;

        // Check if this is a priority sensor
        const isPriority = priorities.some(p => 
          label.toLowerCase().includes(p.toLowerCase()) ||
          sensor.nameOriginal.toLowerCase().includes(p.toLowerCase())
        );
        
        if (!isPriority && widgets.length >= 4) continue;

        const path = `${sensor.id}/${reading.id}`;
        
        // Determine widget type
        let widgetType: 'gauge' | 'graph' | 'text' | 'bar' = 'text';
        let min = 0;
        let max = 100;
        let color = '#00ccff';

        if (unit === '°C' || label.toLowerCase().includes('temp')) {
          widgetType = 'gauge';
          max = 100;
          color = label.toLowerCase().includes('gpu') ? '#ff6600' : '#00ccff';
        } else if (unit === '%') {
          widgetType = 'gauge';
          max = 100;
          color = '#00ff88';
        } else if (unit === 'RPM') {
          widgetType = 'bar';
          max = 3000;
          color = '#aa66ff';
        } else if (unit === 'W') {
          widgetType = 'text';
          max = 300;
          color = '#ffcc00';
        } else if (unit.includes('MHz')) {
          widgetType = 'text';
          max = 6000;
          color = '#00ccff';
        }

        const widgetWidth = widgetType === 'gauge' ? 150 : (widgetType === 'bar' ? 280 : 130);
        const widgetHeight = widgetType === 'gauge' ? 150 : (widgetType === 'bar' ? 35 : 70);

        widgets.push({
          id: `w-${widgets.length}`,
          type: widgetType,
          x: x,
          y: y,
          width: widgetWidth,
          height: widgetHeight,
          sensorPath: path,
          label: label.length > 15 ? label.substring(0, 15) + '...' : label,
          unit: unit,
          min: min,
          max: max,
          thresholds: { warning: max * 0.7, critical: max * 0.85 },
          style: {
            colorPrimary: color,
            showMinMax: widgetType === 'gauge',
            fontSize: widgetType === 'text' ? 22 : undefined,
          },
        });

        addedLabels.add(label);

        // Position next widget
        x += widgetWidth + 20;
        if (x > 600) {
          x = 20;
          y += widgetHeight + 20;
        }
      }
    }

    if (widgets.length > 0) {
      this.widgetManager.loadLayout(widgets);
      console.log(`Created ${widgets.length} widgets`);
    }
  }

  private updateStatusBanner(status: string): void {
    this.statusBanner.classList.remove('connected', 'disconnected', 'error', 'hidden');
    
    switch (status) {
      case 'connected':
      case 'mock':
        this.statusText.textContent = status === 'mock' ? '● Mock Mode' : '● Connected';
        this.statusBanner.classList.add('connected');
        setTimeout(() => this.statusBanner.classList.add('hidden'), 3000);
        break;
      case 'disconnected':
        this.statusText.textContent = '○ HWiNFO64 not detected';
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

// Initialize app
document.addEventListener('DOMContentLoaded', async () => {
  const app = new SensorPanel();
  await app.initialize();
  (window as unknown as { sensorPanel: SensorPanel }).sensorPanel = app;
});
