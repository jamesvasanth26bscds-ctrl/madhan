/**
 * Calcifying Tide Barriers (Level 2+)
 * Dangerous mineral/coral barriers that warn, grow upward to block pathways,
 * and cause collision-based failure/damage if touched.
 */

export class TideBarrierSystem {
  /**
   * @param {number} groundY - Y coordinate of the reef shelf surface
   */
  constructor(groundY) {
    this.groundY = groundY;
    this.active = false;
    this.time = 0;

    this.barriers = [
      {
        x: 410,
        width: 34,
        maxHeight: 115,
        currentHeight: 0,
        state: "dormant", // dormant | warning | growing | active | receding
        timer: 2.5,
      },
      {
        x: 845,
        width: 38,
        maxHeight: 125,
        currentHeight: 0,
        state: "dormant",
        timer: 5.5,
      },
    ];
  }

  /**
   * Enable or disable tide barriers (active in Level 2+).
   * @param {boolean} enabled
   */
  setActive(enabled) {
    this.active = enabled;
    for (let i = 0; i < this.barriers.length; i++) {
      this.barriers[i].state = "dormant";
      this.barriers[i].currentHeight = 0;
      this.barriers[i].timer = 2.5 + i * 3.0;
    }
  }

  /**
   * Update barrier lifecycles and check player collision.
   * @param {number} dt
   * @param {{x: number, y: number, width: number, height: number}} player
   * @returns {boolean} True if player collided with an active barrier
   */
  update(dt, player) {
    if (!this.active) return false;
    this.time += dt;

    for (const b of this.barriers) {
      b.timer -= dt;

      if (b.state === "dormant" && b.timer <= 0) {
        b.state = "warning";
        b.timer = 2.0;
      } else if (b.state === "warning" && b.timer <= 0) {
        b.state = "growing";
        b.timer = 0.65;
      } else if (b.state === "growing") {
        const progress = 1 - Math.max(0, b.timer) / 0.65;
        b.currentHeight = b.maxHeight * progress;
        if (b.timer <= 0) {
          b.currentHeight = b.maxHeight;
          b.state = "active";
          b.timer = 3.2;
        }
      } else if (b.state === "active" && b.timer <= 0) {
        b.state = "receding";
        b.timer = 0.8;
      } else if (b.state === "receding") {
        const progress = Math.max(0, b.timer) / 0.8;
        b.currentHeight = b.maxHeight * progress;
        if (b.timer <= 0) {
          b.currentHeight = 0;
          b.state = "dormant";
          b.timer = 3.5;
        }
      }

      // Collision check when barrier is solid
      if (b.currentHeight > 18) {
        const pLeft = player.x - player.width * 0.35;
        const pRight = player.x + player.width * 0.35;
        const pTop = player.y - player.height * 0.85;
        const pBottom = player.y;

        const bLeft = b.x - b.width * 0.45;
        const bRight = b.x + b.width * 0.45;
        const bTop = this.groundY - b.currentHeight;
        const bBottom = this.groundY;

        if (pRight > bLeft && pLeft < bRight && pBottom > bTop && pTop < bBottom) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Render warning fissures and growing calcified spires.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    if (!this.active) return;

    for (const b of this.barriers) {
      if (b.state === "warning") {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 14);
        ctx.save();
        ctx.shadowColor = "#ff2a85";
        ctx.shadowBlur = 16;
        ctx.fillStyle = `rgba(255, 42, 133, ${0.4 + pulse * 0.5})`;
        ctx.fillRect(b.x - b.width * 0.5, this.groundY - 6, b.width, 8);

        // Warning exclamation
        ctx.fillStyle = "#ff4d9e";
        ctx.font = "700 16px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("!", b.x, this.groundY - 22 - pulse * 6);
        ctx.restore();
      } else if (b.currentHeight > 0) {
        ctx.save();
        ctx.shadowColor = "#ff4d9e";
        ctx.shadowBlur = 14;
        ctx.fillStyle = "#4a1942";
        ctx.strokeStyle = "#ff4d9e";
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(b.x - b.width * 0.5, this.groundY);
        ctx.lineTo(b.x - b.width * 0.25, this.groundY - b.currentHeight * 0.72);
        ctx.lineTo(b.x, this.groundY - b.currentHeight);
        ctx.lineTo(b.x + b.width * 0.28, this.groundY - b.currentHeight * 0.65);
        ctx.lineTo(b.x + b.width * 0.5, this.groundY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }
}
