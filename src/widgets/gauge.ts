import { BaseWidget } from './base';

export class GaugeWidget extends BaseWidget {
  private glowIntensity: number = 0;

  protected render(): void {
    if (!this.ctx || !this.canvas) return;

    const ctx = this.ctx;
    const w = this.config.width;
    const h = this.config.height;
    const style = this.config.style || {};
    
    // Clear
    ctx.clearRect(0, 0, w, h);

    const centerX = w / 2;
    const centerY = h * 0.55;
    const radius = Math.min(w, h) * 0.4;
    const arcWidth = style.arcWidth || Math.max(8, radius * 0.15);
    
    const startAngle = Math.PI * 0.75;
    const endAngle = Math.PI * 2.25;
    const angleRange = endAngle - startAngle;

    // Calculate normalized value
    const min = this.config.min ?? 0;
    const max = this.config.max ?? 100;
    const normalizedValue = Math.max(0, Math.min(1, (this.displayValue - min) / (max - min)));
    const valueAngle = startAngle + normalizedValue * angleRange;
    
    const color = this.getColor(this.displayValue);

    // Background arc (subtle)
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, startAngle, endAngle);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = arcWidth;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Glow effect
    this.glowIntensity = this.lerp(this.glowIntensity, normalizedValue * 0.5, 0.1);
    if (this.glowIntensity > 0.05) {
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = 20 * this.glowIntensity;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, startAngle, valueAngle);
      ctx.strokeStyle = color;
      ctx.lineWidth = arcWidth;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    // Value arc (gradient)
    if (normalizedValue > 0.001) {
      const gradient = ctx.createLinearGradient(
        centerX - radius, centerY,
        centerX + radius, centerY
      );
      gradient.addColorStop(0, style.colorSecondary || '#004466');
      gradient.addColorStop(1, color);

      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, startAngle, valueAngle);
      ctx.strokeStyle = gradient;
      ctx.lineWidth = arcWidth;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Center value text
    if (style.showValue !== false) {
      const fontSize = style.fontSize || Math.max(14, radius * 0.35);
      ctx.font = `600 ${fontSize}px "Segoe UI Variable", "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // Text shadow for readability
      ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 2;
      
      ctx.fillStyle = '#ffffff';
      const valueText = this.displayValue.toFixed(this.displayValue >= 100 ? 0 : 1);
      ctx.fillText(valueText, centerX, centerY);

      // Unit
      const unit = this.config.unit || '';
      if (unit) {
        ctx.font = `400 ${fontSize * 0.5}px "Segoe UI Variable", "Segoe UI", system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.fillText(unit, centerX, centerY + fontSize * 0.7);
      }
      
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
    }

    // Label at bottom
    if (style.showLabel !== false && this.config.label) {
      const labelSize = Math.max(10, radius * 0.2);
      ctx.font = `400 ${labelSize}px "Segoe UI Variable", "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.fillText(this.config.label, centerX, centerY + radius * 0.5);
    }

    // Min/Max indicators
    if (style.showMinMax) {
      const reading = this.getReading();
      if (reading) {
        const indicatorSize = Math.max(9, radius * 0.15);
        ctx.font = `400 ${indicatorSize}px "Segoe UI Variable", "Segoe UI", system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        
        // Min at start of arc
        const minX = centerX + Math.cos(startAngle) * (radius + arcWidth);
        const minY = centerY + Math.sin(startAngle) * (radius + arcWidth);
        ctx.textAlign = 'right';
        ctx.fillText(`↓${reading.valueMin.toFixed(0)}`, minX, minY);
        
        // Max at end of arc
        const maxX = centerX + Math.cos(endAngle) * (radius + arcWidth);
        const maxY = centerY + Math.sin(endAngle) * (radius + arcWidth);
        ctx.textAlign = 'left';
        ctx.fillText(`↑${reading.valueMax.toFixed(0)}`, maxX, maxY);
      }
    }
  }
}
