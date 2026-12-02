import type { TelemetryUpdate, SensorReading, TelemetryStatus } from '../types/telemetry';

interface ReadingHistory {
  timestamps: number[];
  values: number[];
}

class TelemetryStore {
  private currentData: TelemetryUpdate | null = null;
  private status: TelemetryStatus = {
    connected: false,
    source: 'none',
    lastUpdate: 0,
  };
  
  // Rolling history for graphs (keyed by "sensorId/readingId")
  private history: Map<string, ReadingHistory> = new Map();
  private maxHistorySeconds = 60;
  private maxHistoryPoints = 240; // 60s at 250ms interval

  update(data: TelemetryUpdate): void {
    this.currentData = data;
    this.status.connected = data.status === 'connected' || data.status === 'mock';
    this.status.source = data.status === 'mock' ? 'mock' : 'sharedmemory';
    this.status.lastUpdate = data.timestamp;

    // Update history for each reading
    for (const sensor of data.sensors) {
      for (const reading of sensor.readings) {
        const key = `${sensor.id}/${reading.id}`;
        this.addToHistory(key, data.timestamp, reading.value);
      }
    }
  }

  private addToHistory(key: string, timestamp: number, value: number): void {
    let hist = this.history.get(key);
    if (!hist) {
      hist = { timestamps: [], values: [] };
      this.history.set(key, hist);
    }

    hist.timestamps.push(timestamp);
    hist.values.push(value);

    // Prune old data
    const cutoff = timestamp - this.maxHistorySeconds * 1000;
    while (hist.timestamps.length > 0 && hist.timestamps[0] < cutoff) {
      hist.timestamps.shift();
      hist.values.shift();
    }

    // Also cap total points
    while (hist.timestamps.length > this.maxHistoryPoints) {
      hist.timestamps.shift();
      hist.values.shift();
    }
  }

  setStatus(status: TelemetryStatus): void {
    this.status = status;
  }

  getStatus(): TelemetryStatus {
    return this.status;
  }

  getReading(sensorPath: string): SensorReading | null {
    if (!this.currentData) return null;
    
    const [sensorIdStr, readingIdStr] = sensorPath.split('/');
    const sensorId = parseInt(sensorIdStr, 10);
    const readingId = parseInt(readingIdStr, 10);

    for (const sensor of this.currentData.sensors) {
      if (sensor.id === sensorId) {
        for (const reading of sensor.readings) {
          if (reading.id === readingId) {
            return reading;
          }
        }
      }
    }
    return null;
  }

  getHistory(sensorPath: string): ReadingHistory | null {
    return this.history.get(sensorPath) || null;
  }

  getAllSensors() {
    return this.currentData?.sensors || [];
  }

  setMaxHistorySeconds(seconds: number): void {
    this.maxHistorySeconds = seconds;
    this.maxHistoryPoints = Math.ceil(seconds * 4); // Assuming 250ms max rate
  }
}

export const telemetryStore = new TelemetryStore();
