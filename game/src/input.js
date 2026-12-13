// SPDX-License-Identifier: MIT
// Keyboard and mouse, one verb: press / hold / release.
// The same press charges a cast, strikes on the bite, and reels in the fight —
// reading the water is the skill, not remembering buttons.

export class Input {
  constructor(canvas, hooks) {
    this.held = false;
    this.depth = 0;      // -1 shallower .. 1 deeper, from W/S
    this.lean = 0;       // A/D during a fight
    this.keys = new Set();
    this.hooks = hooks;

    const press = (e) => { e.preventDefault(); if (!this.held) { this.held = true; hooks.onPress(); } };
    const release = () => { if (this.held) { this.held = false; hooks.onRelease(); } };
    canvas.addEventListener('mousedown', (e) => { hooks.onClick?.(e); press(e); });
    window.addEventListener('mouseup', release);
    canvas.addEventListener('wheel', (e) => { hooks.onWheel?.(Math.sign(e.deltaY)); }, { passive: true });

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      this.keys.add(k);
      if (k === ' ' || k === 'enter') { e.preventDefault(); if (!this.held) { this.held = true; hooks.onPress(); } }
      else hooks.onKey?.(k);
      this.refreshAxes();
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      this.keys.delete(k);
      if (k === ' ' || k === 'enter') { this.held = false; hooks.onRelease(); }
      this.refreshAxes();
    });
  }

  refreshAxes() {
    this.depth = (this.keys.has('s') || this.keys.has('arrowdown') ? 1 : 0)
      - (this.keys.has('w') || this.keys.has('arrowup') ? 1 : 0);
    this.lean = (this.keys.has('d') || this.keys.has('arrowright') ? 1 : 0)
      - (this.keys.has('a') || this.keys.has('arrowleft') ? 1 : 0);
  }

  get reel() { return this.held; }
}
