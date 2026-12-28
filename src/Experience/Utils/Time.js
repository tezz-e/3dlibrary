import EventEmitter from './EventEmitter.js';

export default class Time extends EventEmitter {
  constructor() {
    super();
    this.start = performance.now();
    this.current = this.start;
    this.elapsed = 0;
    this.delta = 16;
    this.rafId = null;
    this.disposed = false;

    this.tick = this.tick.bind(this);
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  tick() {
    if (this.disposed) return;

    const currentTime = performance.now();
    // Clamp delta so tab switching doesn't jump damping animations.
    this.delta = Math.min(currentTime - this.current, 60);
    this.current = currentTime;
    this.elapsed = (currentTime - this.start) * 0.001;

    this.trigger('tick');
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  destroy() {
    this.disposed = true;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
    }
  }
}
