import { listen, emit } from '@tauri-apps/api/event';
import type { TelemetryUpdate, TelemetryStatus } from '../types/telemetry';

type TelemetryCallback = (data: TelemetryUpdate) => void;
type StatusCallback = (status: TelemetryStatus) => void;

class EventBus {
  private telemetryListeners: Set<TelemetryCallback> = new Set();
  private statusListeners: Set<StatusCallback> = new Set();
  private unlistenTelemetry: (() => void) | null = null;
  private unlistenStatus: (() => void) | null = null;

  async initialize(): Promise<void> {
    // Listen for telemetry updates from Rust backend
    this.unlistenTelemetry = await listen<TelemetryUpdate>('telemetry-update', (event) => {
      this.telemetryListeners.forEach(cb => cb(event.payload));
    });

    // Listen for status changes
    this.unlistenStatus = await listen<TelemetryStatus>('telemetry-status', (event) => {
      this.statusListeners.forEach(cb => cb(event.payload));
    });
  }

  onTelemetryUpdate(callback: TelemetryCallback): () => void {
    this.telemetryListeners.add(callback);
    return () => this.telemetryListeners.delete(callback);
  }

  onStatusChange(callback: StatusCallback): () => void {
    this.statusListeners.add(callback);
    return () => this.statusListeners.delete(callback);
  }

  async requestPollIntervalChange(intervalMs: number): Promise<void> {
    await emit('set-poll-interval', intervalMs);
  }

  async requestMockMode(enabled: boolean): Promise<void> {
    await emit('set-mock-mode', enabled);
  }

  async requestReconnect(): Promise<void> {
    await emit('request-reconnect', null);
  }

  destroy(): void {
    this.unlistenTelemetry?.();
    this.unlistenStatus?.();
    this.telemetryListeners.clear();
    this.statusListeners.clear();
  }
}

export const eventBus = new EventBus();
