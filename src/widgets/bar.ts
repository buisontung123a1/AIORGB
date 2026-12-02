import { BaseWidget } from './base';

export class BarWidget extends BaseWidget {
  protected render(): void {
    if (!this.ctx || !this.canvas) return;

    const ctx = this.ctx;
    const w = this.config.width;
    const h = this.config.height;
    const style = this.config.style || {};
    
    ctx.clearRect(0, 0, w, h);

    const isHorizontal = w > h;
    const barHeight = isHorizontal ? Math.min(h * 0.4, 20) : w * 0.6;
    const barWidth = isHorizontal ? w - 80 : w * 0.6;
    
    const min = this.config.min ?? 0;
    const max = this.config.max ?? 100;
    const normalizedValue = Math.max(0, Math.min(1, (this.displayValue - min) / (max - min)));
    const color = this.getColor(this.displayValue);

    if (isHorizontal) {
      const barX = 40;
      const barY = (h - barHeight) / 2;

      // Background bar
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.beginPath();
      ctx.roundRect(barX, barY, barWidth, barHeight, barHeight / 2);
      ctx.fill();

      // Value bar with glow
      if (normalizedValue > 0.01) {
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = 15;
        
        const gradient = ctx.createLinearGradient(barX, 0, barX + barWidth, 0);
        gradient.addColorStop(0, style.colorSecondary || '#004466');
        gradient.addColorStop(normalizedValue, color);
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.roundRect(barX, barY, barWidth * normalizedValue, barHeight, barHeight / 2);
        ctx.fill();
        ctx.restore();
      }

      // Value text on right
      ctx.font = `bold ${Math.min(h * 0.5, 16)}px "Segoe UI Variable", "Segoe UI", sans-serif`;
      ctx.fillStyle = color;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
      ctx.shadowBlur = 3;
      ctx.fillText(`${this.displayValue.toFixed(0)}${this.config.unit || ''}`, w - 5, h / 2);
      ctx.shadowBlur = 0;

      // Label on left
      if (this.config.label) {
        ctx.font = `${Math.min(h * 0.4, 12)}px "Segoe UI Variable", "Segoe UI", sans-serif`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.textAlign = 'left';
        ctx.fillText(this.config.label, 5, h / 2);
      }
    } else {
      // Vertical bar
      const barX = (w - barHeight) / 2;
      const barY = 25;
      const actualBarHeight = h - 50;

      // Background
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.beginPath();
      ctx.roundRect(barX, barY, barHeight, actualBarHeight, barHeight / 2);
      ctx.fill();

      // Value bar (from bottom)
      if (normalizedValue > 0.01) {
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = 15;
        
        const fillHeight = actualBarHeight * normalizedValue;
        const fillY = barY + actualBarHeight - fillHeight;
        
        const gradient = ctx.createLinearGradient(0, barY + actualBarHeight, 0, barY);
        gradient.addColorStop(0, style.colorSecondary || '#004466');
        gradient.addColorStop(normalizedValue, color);
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.roundRect(barX, fillY, barHeight, fillHeight, barHeight / 2);
        ctx.fill();
        ctx.restore();
      }

      // Value text on top
      ctx.font = `bold 14px "Segoe UI Variable", "Segoe UI", sans-serif`;
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`${this.displayValue.toFixed(0)}`, w / 2, 5);

      // Label at bottom
      if (this.config.label) {
        ctx.font = `10px "Segoe UI Variable", "Segoe UI", sans-serif`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.textBaseline = 'bottom';
        ctx.fillText(this.config.label, w / 2, h - 5);
      }
    }
  }
}
