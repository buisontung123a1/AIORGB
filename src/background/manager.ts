import type { BackgroundConfig, OverlayConfig } from '../types/telemetry';
import { ParticleBackground } from './particles';

export class BackgroundManager {
  private container: HTMLElement;
  private overlayEl: HTMLElement;
  private mediaEl: HTMLVideoElement | HTMLImageElement | null = null;
  private canvasEl: HTMLCanvasElement | null = null;
  private particleBg: ParticleBackground | null = null;
  private _currentConfig: BackgroundConfig | null = null;

  constructor(containerEl: HTMLElement, overlayEl: HTMLElement) {
    this.container = containerEl;
    this.overlayEl = overlayEl;
  }

  setBackground(config: BackgroundConfig): void {
    this.cleanup();
    this._currentConfig = config;

    switch (config.type) {
      case 'none':
        this.container.style.background = 'transparent';
        break;

      case 'solid':
        this.container.style.background = config.color || '#1a1a2e';
        break;

      case 'gradient':
        const colors = config.gradientColors || ['#1a1a2e', '#16213e'];
        const angle = config.gradientAngle || 135;
        this.container.style.background = `linear-gradient(${angle}deg, ${colors.join(', ')})`;
        break;

      case 'image':
        if (config.mediaPath) {
          this.createImageBackground(config);
        }
        break;

      case 'video':
        if (config.mediaPath) {
          this.createVideoBackground(config);
        }
        break;

      case 'particles':
        this.createParticleBackground(config);
        break;
    }
  }

  private createImageBackground(config: BackgroundConfig): void {
    this.container.style.background = `url("${config.mediaPath}") center/cover no-repeat`;
    
    if (config.opacity !== undefined && config.opacity < 1) {
      this.container.style.opacity = config.opacity.toString();
    }

    if (config.tint) {
      const overlay = document.createElement('div');
      overlay.className = 'bg-tint';
      overlay.style.cssText = `
        position: absolute;
        inset: 0;
        background: ${config.tint};
        mix-blend-mode: multiply;
        pointer-events: none;
      `;
      this.container.appendChild(overlay);
    }
  }

  private createVideoBackground(config: BackgroundConfig): void {
    this.container.style.background = '#000';
    
    const video = document.createElement('video');
    video.className = 'bg-video';
    video.autoplay = true;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.src = config.mediaPath!;
    
    if (config.playbackSpeed) {
      video.playbackRate = config.playbackSpeed;
    }
    
    video.style.cssText = `
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      opacity: ${config.opacity ?? 1};
      pointer-events: none;
    `;

    if (config.tint) {
      video.style.filter = `hue-rotate(0deg)`;
    }

    this.container.appendChild(video);
    this.mediaEl = video;
  }

  private createParticleBackground(config: BackgroundConfig): void {
    // Create canvas for particle rendering
    const canvas = document.createElement('canvas');
    canvas.className = 'bg-particles';
    canvas.style.cssText = `
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    `;
    
    this.container.style.background = config.color || '#0a0a1a';
    this.container.appendChild(canvas);
    this.canvasEl = canvas;

    // Initialize particle system
    this.particleBg = new ParticleBackground(canvas, {
      particleCount: 60,
      color: config.tint || '#00ccff',
      opacity: config.opacity ?? 0.5,
      speed: config.playbackSpeed ?? 1,
    });
    this.particleBg.start();
  }

  setOverlay(config: OverlayConfig): void {
    if (!config.enabled) {
      this.overlayEl.style.display = 'none';
      return;
    }

    this.overlayEl.style.display = 'block';

    switch (config.type) {
      case 'solid':
        this.overlayEl.style.background = config.color || 'rgba(0, 0, 0, 0.3)';
        break;

      case 'gradient':
        this.overlayEl.style.background = `linear-gradient(180deg, 
          rgba(0, 0, 0, ${(config.opacity || 0.3) * 0.5}) 0%,
          rgba(0, 0, 0, ${config.opacity || 0.3}) 100%)`;
        break;

      case 'vignette':
        this.overlayEl.style.background = `radial-gradient(ellipse at center,
          transparent 20%,
          rgba(0, 0, 0, ${config.opacity || 0.4}) 100%)`;
        break;
    }

    if (config.blur && config.blur > 0) {
      this.overlayEl.style.backdropFilter = `blur(${config.blur}px)`;
      (this.overlayEl.style as CSSStyleDeclaration & { webkitBackdropFilter: string }).webkitBackdropFilter = `blur(${config.blur}px)`;
    } else {
      this.overlayEl.style.backdropFilter = 'none';
    }
  }

  private cleanup(): void {
    if (this.mediaEl) {
      if (this.mediaEl instanceof HTMLVideoElement) {
        this.mediaEl.pause();
        this.mediaEl.src = '';
      }
      this.mediaEl.remove();
      this.mediaEl = null;
    }

    if (this.particleBg) {
      this.particleBg.stop();
      this.particleBg = null;
    }

    if (this.canvasEl) {
      this.canvasEl.remove();
      this.canvasEl = null;
    }

    // Remove tint overlays
    this.container.querySelectorAll('.bg-tint').forEach(el => el.remove());
    this.container.style.background = '';
    this.container.style.opacity = '';
  }

  destroy(): void {
    this.cleanup();
  }
}
