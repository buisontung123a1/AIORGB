import { BaseWidget } from './base';

export class TextWidget extends BaseWidget {
  protected createDOM(): void {
    const wrapper = document.createElement('div');
    wrapper.className = `widget widget-text`;
    wrapper.id = `widget-${this.config.id}`;
    wrapper.style.cssText = `
      position: absolute;
      left: ${this.config.x}px;
      top: ${this.config.y}px;
      width: ${this.config.width}px;
      height: ${this.config.height}px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      font-family: "Segoe UI Variable", "Segoe UI", system-ui, sans-serif;
    `;

    // Value element
    const valueEl = document.createElement('div');
    valueEl.className = 'text-value';
    valueEl.style.cssText = `
      font-size: ${this.config.style?.fontSize || 24}px;
      font-weight: 600;
      color: #ffffff;
      text-shadow: 0 2px 4px rgba(0, 0, 0, 0.8);
      font-variant-numeric: tabular-nums;
      transition: color 0.3s ease;
    `;
    wrapper.appendChild(valueEl);

    // Label element
    if (this.config.label) {
      const labelEl = document.createElement('div');
      labelEl.className = 'text-label';
      labelEl.textContent = this.config.label;
      labelEl.style.cssText = `
        font-size: ${Math.max(10, (this.config.style?.fontSize || 24) * 0.5)}px;
        font-weight: 400;
        color: rgba(255, 255, 255, 0.6);
        margin-top: 4px;
      `;
      wrapper.appendChild(labelEl);
    }

    this.container.appendChild(wrapper);
  }

  protected render(): void {
    const wrapper = this.container.querySelector(`#widget-${this.config.id}`) as HTMLElement;
    if (!wrapper) return;

    const valueEl = wrapper.querySelector('.text-value') as HTMLElement;
    if (!valueEl) return;

    const color = this.getColor(this.displayValue);
    const decimals = this.displayValue >= 100 ? 0 : this.displayValue >= 10 ? 1 : 2;
    
    valueEl.textContent = `${this.displayValue.toFixed(decimals)} ${this.config.unit || ''}`;
    valueEl.style.color = color;
  }
}
