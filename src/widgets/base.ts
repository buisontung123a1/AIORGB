import type { WidgetConfig, SensorReading } from '../types/telemetry';
import { telemetryStore } from '../core/store';

export abstract class BaseWidget {
  protected config: WidgetConfig;
  protected container: HTMLElement;
  protected canvas: HTMLCanvasElement | null = null;
  protected ctx: CanvasRenderingContext2D | null = null;
  protected dpr: number = window.devicePixelRatio || 1;
  protected animationFrame: number | null = null;
  protected lastValue: number = 0;
  protected displayValue: number = 0; // Smoothly animated value

  constructor(config: WidgetConfig, container: HTMLElement) {
    this.config = config;
    this.container = container;
    this.createDOM();
  }

  protected createDOM(): void {
    const wrapper = document.createElement('div');
    wrapper.className = `widget widget-${this.config.type}`;
    wrapper.id = `widget-${this.config.id}`;
    wrapper.style.cssText = `
      position: absolute;
      left: ${this.config.x}px;
      top: ${this.config.y}px;
      width: ${this.config.width}px;
      height: ${this.config.height}px;
    `;

    this.canvas = document.createElement('canvas');
    this.canvas.width = this.config.width * this.dpr;
    this.canvas.height = this.config.height * this.dpr;
    this.canvas.style.width = `${this.config.width}px`;
    this.canvas.style.height = `${this.config.height}px`;
    
    this.ctx = this.canvas.getContext('2d', { alpha: true });
    if (this.ctx) {
      this.ctx.scale(this.dpr, this.dpr);
    }

    wrapper.appendChild(this.canvas);
    this.container.appendChild(wrapper);
  }

  protected getReading(): SensorReading | null {
    if (!this.config.sensorPath) return null;
    return telemetryStore.getReading(this.config.sensorPath);
  }

  protected getColor(value: number): string {
    const style = this.config.style || {};
    const thresholds = this.config.thresholds;
    
    if (thresholds) {
      if (value >= thresholds.critical) {
        return style.colorCritical || '#ff4444';
      }
      if (value >= thresholds.warning) {
        return style.colorWarning || '#ffaa00';
      }
    }
    return style.colorPrimary || '#00ccff';
  }

  protected lerp(current: number, target: number, factor: number): number {
    return current + (target - current) * factor;
  }

  protected easeOutCubic(t: number): number {
    return 1 - Math.pow(1 - t, 3);
  }

  update(): void {
    const reading = this.getReading();
    if (reading) {
      this.lastValue = reading.value;
    }
    
    // Smooth animation - ease toward target value
    const smoothFactor = 0.15;
    this.displayValue = this.lerp(this.displayValue, this.lastValue, smoothFactor);
    
    this.render();
  }

  protected abstract render(): void;

  resize(width: number, height: number): void {
    this.config.width = width;
    this.config.height = height;
    
    if (this.canvas && this.ctx) {
      this.canvas.width = width * this.dpr;
      this.canvas.height = height * this.dpr;
      this.canvas.style.width = `${width}px`;
      this.canvas.style.height = `${height}px`;
      this.ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.ctx.scale(this.dpr, this.dpr);
    }
  }

  setPosition(x: number, y: number): void {
    this.config.x = x;
    this.config.y = y;
    const wrapper = this.container.querySelector(`#widget-${this.config.id}`) as HTMLElement;
    if (wrapper) {
      wrapper.style.left = `${x}px`;
      wrapper.style.top = `${y}px`;
    }
  }

  getConfig(): WidgetConfig {
    return this.config;
  }

  destroy(): void {
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
    }
    const wrapper = this.container.querySelector(`#widget-${this.config.id}`);
    wrapper?.remove();
  }
}
