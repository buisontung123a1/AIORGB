// HWiNFO64 Shared Memory types matching the SDK v2 structures

export enum SensorType {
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

export interface SensorReading {
  id: number;
  sensorId: number;
  readingType: SensorType;
  labelOriginal: string;
  labelUser: string;
  unit: string;
  value: number;
  valueMin: number;
  valueMax: number;
  valueAvg: number;
}

export interface Sensor {
  id: number;
  instanceId: number;
  nameOriginal: string;
  nameUser: string;
  readings: SensorReading[];
}

export interface TelemetryUpdate {
  timestamp: number;
  status: 'connected' | 'disconnected' | 'mock';
  pollIntervalMs: number;
  sensors: Sensor[];
}

export interface TelemetryStatus {
  connected: boolean;
  source: 'sharedmemory' | 'registry' | 'mock' | 'none';
  hwinfoVersion?: string;
  lastUpdate: number;
}

// Widget configuration types
export type WidgetType = 'gauge' | 'graph' | 'text' | 'bar' | 'icon';

export interface WidgetConfig {
  id: string;
  type: WidgetType;
  x: number;
  y: number;
  width: number;
  height: number;
  sensorPath?: string; // "sensorId/readingId" to bind
  label?: string;
  unit?: string;
  min?: number;
  max?: number;
  thresholds?: {
    warning: number;
    critical: number;
  };
  style?: {
    colorPrimary?: string;
    colorSecondary?: string;
    colorWarning?: string;
    colorCritical?: string;
    fontSize?: number;
    showLabel?: boolean;
    showValue?: boolean;
    showMinMax?: boolean;
    arcWidth?: number;
    graphHistory?: number; // seconds
  };
}

export interface LayoutConfig {
  version: number;
  name: string;
  width: number;
  height: number;
  widgets: WidgetConfig[];
}

export interface BackgroundConfig {
  type: 'none' | 'solid' | 'gradient' | 'image' | 'video' | 'particles';
  color?: string;
  gradientColors?: string[];
  gradientAngle?: number;
  mediaPath?: string;
  opacity?: number;
  playbackSpeed?: number;
  tint?: string;
  blur?: number;
}

export interface OverlayConfig {
  enabled: boolean;
  type: 'solid' | 'gradient' | 'vignette';
  color?: string;
  opacity?: number;
  blur?: number;
}

export interface SettingsConfig {
  pollInterval: number; // 250, 500, 1000ms
  useMockData: boolean;
  background: BackgroundConfig;
  overlay: OverlayConfig;
  windowState: {
    x?: number;
    y?: number;
    width: number;
    height: number;
    alwaysOnTop: boolean;
    frameless: boolean;
  };
}
