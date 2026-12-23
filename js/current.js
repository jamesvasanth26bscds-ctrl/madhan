/**
 * Shifting Ocean Current System
 * Generates dynamic underwater currents with varying strengths and directions
 * that push against or assist cargo barges.
 */

export class OceanCurrentSystem {
  constructor() {
    // Level 1: Gentle introductory currents only
    this.phases = [
      { name: "Gentle East Drift", direction: 1, strength: 0.45, duration: 12 },
      { name: "Calm Atoll Eddy", direction: 1, strength: 0.2, duration: 10 },
      { name: "Mild West Drift", direction: -1, strength: 0.35, duration: 10 },
    ];

    this.phaseIndex = 0;
    this.phaseTimer = 0;

    this.direction = this.phases[0].direction;
    this.strength = this.phases[0].strength;
    this.currentVelocity = this.direction * this.strength;
  }

  /**
   * Configure current phases for Level 1 (gentle) or Level 2 (stronger shifting currents).
   * @param {number} level
   */
  setLevel(level) {
    this.phaseIndex = 0;
    this.phaseTimer = 0;
    if (level >= 2) {
      this.phases = [
        { name: "Strong West Surge", direction: -1, strength: 1.2, duration: 10 },
        { name: "Riptide East", direction: 1, strength: 0.95, duration: 8 },
        { name: "Abyssal West Gale", direction: -1, strength: 1.65, duration: 11 },
        { name: "Turbulent Eddy", direction: 1, strength: 0.4, duration: 7 },
      ];
    } else {
      this.phases = [
        { name: "Gentle East Drift", direction: 1, strength: 0.45, duration: 12 },
        { name: "Calm Atoll Eddy", direction: 1, strength: 0.2, duration: 10 },
        { name: "Mild West Drift", direction: -1, strength: 0.35, duration: 10 },
      ];
    }
  }

  /**
   * Advance current phase timer and smoothly interpolate current velocity.
   * @param {number} dt - Delta time in seconds
   */
  update(dt) {
    const phase = this.phases[this.phaseIndex];
    this.phaseTimer += dt;

    if (this.phaseTimer >= phase.duration) {
      this.phaseTimer = 0;
      this.phaseIndex = (this.phaseIndex + 1) % this.phases.length;
    }

    const targetPhase = this.phases[this.phaseIndex];
    const targetVelocity = targetPhase.direction * targetPhase.strength;

    // Smoothly shift current velocity
    const lerpRate = Math.min(1, dt * 1.4);
    this.currentVelocity += (targetVelocity - this.currentVelocity) * lerpRate;
    this.direction = this.currentVelocity >= 0 ? 1 : -1;
    this.strength = Math.abs(this.currentVelocity);
  }

  /**
   * Return the hydrodynamic force exerted by the current on a barge.
   * @returns {number}
   */
  getForce() {
    return this.currentVelocity * 1100;
  }

  /**
   * Render a compact current indicator in the top-right corner.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} canvasWidth
   */
  render(ctx, canvasWidth) {
    const phase = this.phases[this.phaseIndex];
    const boxW = 220;
    const boxH = 56;
    const x = canvasWidth - boxW - 16;
    const y = 16;

    ctx.save();
    ctx.fillStyle = "rgba(15, 20, 30, 0.7)";
    ctx.strokeStyle = this.direction < 0 ? "rgba(244, 114, 182, 0.55)" : "rgba(56, 189, 248, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 13px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    const arrow = this.direction >= 0 ? "→" : "←";
    ctx.fillText(`Current: ${arrow} ${phase.name}`, x + 12, y + 10);

    // Strength bar
    const barX = x + 12;
    const barY = y + 34;
    const barW = boxW - 24;
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(barX, barY, barW, 8);

    const fillRatio = Math.min(1, this.strength / 1.7);
    ctx.fillStyle = this.direction < 0 ? "#f472b6" : "#38bdf8";
    ctx.fillRect(barX, barY, barW * fillRatio, 8);
    ctx.restore();
  }
}
