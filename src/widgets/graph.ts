import { BaseWidget } from './base';
import { telemetryStore } from '../core/store';

export class GraphWidget extends BaseWidget {
  protected render(): void {
    if (!this.ctx || !this.canvas) return;

    const ctx = this.ctx;
    const w = this.config.width;
    const h = this.config.height;
    const style = this.config.style || {};
    const padding = { top: 20, right: 10, bottom: 25, left: 45 };

    // Clear
    ctx.clearRect(0, 0, w, h);

    // Glass background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 8);
    ctx.fill();

    const graphW = w - padding.left - padding.right;
    const graphH = h - padding.top - padding.bottom;
    const graphX = padding.left;
    const graphY = padding.top;

    // Get history data
    const history = this.config.sensorPath 
      ? telemetryStore.getHistory(this.config.sensorPath) 
      : null;

    const min = this.config.min ?? 0;
    const max = this.config.max ?? 100;
    const range = max - min;
    const color = this.getColor(this.displayValue);

    // Grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    
    // Horizontal grid (5 lines)
    for (let i = 0; i <= 4; i++) {
      const y = graphY + (graphH / 4) * i;
      ctx.beginPath();
      ctx.moveTo(graphX, y);
      ctx.lineTo(graphX + graphW, y);
      ctx.stroke();
    }

    // Y-axis labels
    ctx.font = '10px "Segoe UI Variable", "Segoe UI", sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= 4; i++) {
      const value = max - (range / 4) * i;
      const y = graphY + (graphH / 4) * i;
      ctx.fillText(value.toFixed(0), graphX - 5, y);
    }

    // Draw graph line
    if (history && history.values.length > 1) {
      const historySeconds = style.graphHistory || 30;
      const now = Date.now();
      const startTime = now - historySeconds * 1000;

      // Build points array
      const points: { x: number; y: number; value: number }[] = [];
      
      for (let i = 0; i < history.timestamps.length; i++) {
        const t = history.timestamps[i];
        if (t < startTime) continue;
        
        const timeOffset = (t - startTime) / (historySeconds * 1000);
        const x = graphX + timeOffset * graphW;
        const normalizedValue = Math.max(0, Math.min(1, (history.values[i] - min) / range));
        const y = graphY + graphH - normalizedValue * graphH;
        
        points.push({ x, y, value: history.values[i] });
      }

      if (points.length > 1) {
        // Fill gradient under the line
        const gradient = ctx.createLinearGradient(0, graphY, 0, graphY + graphH);
        gradient.addColorStop(0, `${color}40`);
        gradient.addColorStop(1, `${color}05`);

        ctx.beginPath();
        ctx.moveTo(points[0].x, graphY + graphH);
        
        // Smooth curve using bezier
        for (let i = 0; i < points.length; i++) {
          if (i === 0) {
            ctx.lineTo(points[i].x, points[i].y);
          } else {
            const prev = points[i - 1];
            const curr = points[i];
            const cpX = (prev.x + curr.x) / 2;
            ctx.bezierCurveTo(cpX, prev.y, cpX, curr.y, curr.x, curr.y);
          }
        }
        
        ctx.lineTo(points[points.length - 1].x, graphY + graphH);
        ctx.closePath();
        ctx.fillStyle = gradient;
        ctx.fill();

        // Line with glow
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        
        ctx.beginPath();
        for (let i = 0; i < points.length; i++) {
          if (i === 0) {
            ctx.moveTo(points[i].x, points[i].y);
          } else {
            const prev = points[i - 1];
            const curr = points[i];
            const cpX = (prev.x + curr.x) / 2;
            ctx.bezierCurveTo(cpX, prev.y, cpX, curr.y, curr.x, curr.y);
          }
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        // Current value dot
        const lastPoint = points[points.length - 1];
        ctx.beginPath();
        ctx.arc(lastPoint.x, lastPoint.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(lastPoint.x, lastPoint.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
    }

    // Label
    if (this.config.label) {
      ctx.font = '12px "Segoe UI Variable", "Segoe UI", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(this.config.label, padding.left, 4);
    }

    // Current value display
    const reading = this.getReading();
    if (reading) {
      ctx.font = 'bold 14px "Segoe UI Variable", "Segoe UI", sans-serif';
      ctx.fillStyle = color;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      const valueText = `${this.displayValue.toFixed(1)} ${this.config.unit || ''}`;
      ctx.fillText(valueText, w - padding.right, 4);
    }
  }
}
