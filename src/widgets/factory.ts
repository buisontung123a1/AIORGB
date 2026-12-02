import type { WidgetConfig } from '../types/telemetry';
import { BaseWidget } from './base';
import { GaugeWidget } from './gauge';
import { GraphWidget } from './graph';
import { TextWidget } from './text';
import { BarWidget } from './bar';

export function createWidget(config: WidgetConfig, container: HTMLElement): BaseWidget {
  switch (config.type) {
    case 'gauge':
      return new GaugeWidget(config, container);
    case 'graph':
      return new GraphWidget(config, container);
    case 'text':
      return new TextWidget(config, container);
    case 'bar':
      return new BarWidget(config, container);
    default:
      return new TextWidget(config, container);
  }
}

export class WidgetManager {
  private widgets: Map<string, BaseWidget> = new Map();
  private container: HTMLElement;
  private animationFrame: number | null = null;
  private lastFrameTime: number = 0;
  private targetFPS: number = 60;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  addWidget(config: WidgetConfig): void {
    if (this.widgets.has(config.id)) {
      this.removeWidget(config.id);
    }
    
    const widget = createWidget(config, this.container);
    this.widgets.set(config.id, widget);
  }

  removeWidget(id: string): void {
    const widget = this.widgets.get(id);
    if (widget) {
      widget.destroy();
      this.widgets.delete(id);
    }
  }

  loadLayout(configs: WidgetConfig[]): void {
    // Clear existing widgets
    this.widgets.forEach(widget => widget.destroy());
    this.widgets.clear();
    
    // Create new widgets
    for (const config of configs) {
      this.addWidget(config);
    }
  }

  startRenderLoop(): void {
    const frameInterval = 1000 / this.targetFPS;
    
    const renderFrame = (timestamp: number) => {
      const elapsed = timestamp - this.lastFrameTime;
      
      if (elapsed >= frameInterval) {
        this.lastFrameTime = timestamp - (elapsed % frameInterval);
        
        // Update all widgets
        this.widgets.forEach(widget => widget.update());
      }
      
      this.animationFrame = requestAnimationFrame(renderFrame);
    };
    
    this.animationFrame = requestAnimationFrame(renderFrame);
  }

  stopRenderLoop(): void {
    if (this.animationFrame !== null) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
  }

  setTargetFPS(fps: number): void {
    this.targetFPS = Math.max(1, Math.min(120, fps));
  }

  getConfigs(): WidgetConfig[] {
    return Array.from(this.widgets.values()).map(w => w.getConfig());
  }

  destroy(): void {
    this.stopRenderLoop();
    this.widgets.forEach(widget => widget.destroy());
    this.widgets.clear();
  }
}
