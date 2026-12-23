/**
 * Crumbling Reef Floor Tiles (Level 2)
 * Unstable tiles that start a 2-second countdown when stepped on,
 * cracking, glowing, and collapsing after 2 seconds.
 */

export class CrumblingTileSystem {
  /**
   * @param {number} groundY - Y coordinate of the reef shelf surface
   */
  constructor(groundY) {
    this.groundY = groundY;
    this.active = false;

    this.tiles = [
      { x: 220, y: groundY - 24, width: 84, height: 18, state: "intact", timer: 2.0, respawnTimer: 0 },
      { x: 460, y: groundY - 36, width: 84, height: 18, state: "intact", timer: 2.0, respawnTimer: 0 },
      { x: 720, y: groundY - 28, width: 84, height: 18, state: "intact", timer: 2.0, respawnTimer: 0 },
      { x: 990, y: groundY - 34, width: 84, height: 18, state: "intact", timer: 2.0, respawnTimer: 0 },
    ];
  }

  /**
   * Enable or disable crumbling tiles (active in Level 2+).
   * @param {boolean} enabled
   */
  setActive(enabled) {
    this.active = enabled;
    for (const tile of this.tiles) {
      tile.state = "intact";
      tile.timer = 2.0;
      tile.respawnTimer = 0;
    }
  }

  /**
   * Return solid colliders for non-collapsed tiles.
   * @returns {Array<{x: number, y: number, width: number, height: number}>}
   */
  getColliders() {
    if (!this.active) return [];
    return this.tiles.filter((t) => t.state !== "collapsed");
  }

  /**
   * Update tile countdowns, collapses, and respawns.
   * @param {number} dt
   * @param {{x: number, y: number, width: number, isGrounded: boolean}} player
   */
  update(dt, player) {
    if (!this.active) return;

    const halfW = player.width * 0.4;
    for (const tile of this.tiles) {
      if (tile.state === "intact") {
        const onTop =
          player.isGrounded &&
          Math.abs(player.y - tile.y) <= 4 &&
          player.x + halfW > tile.x &&
          player.x - halfW < tile.x + tile.width;

        if (onTop) {
          tile.state = "cracking";
          tile.timer = 2.0;
        }
      } else if (tile.state === "cracking") {
        tile.timer -= dt;
        if (tile.timer <= 0) {
          tile.state = "collapsed";
          tile.respawnTimer = 4.5;
        }
      } else if (tile.state === "collapsed") {
        tile.respawnTimer -= dt;
        if (tile.respawnTimer <= 0) {
          tile.state = "intact";
          tile.timer = 2.0;
        }
      }
    }
  }

  /**
   * Render intact and cracking/glowing tiles.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    if (!this.active) return;

    for (const tile of this.tiles) {
      if (tile.state === "collapsed") continue;

      const isCracking = tile.state === "cracking";
      const progress = isCracking ? 1 - Math.max(0, tile.timer) / 2.0 : 0;
      const shakeX = isCracking ? (Math.random() - 0.5) * 4 * progress : 0;

      ctx.save();
      ctx.translate(tile.x + shakeX, tile.y);

      if (isCracking) {
        ctx.shadowColor = progress > 0.6 ? "#ff4d9e" : "#ffbe0b";
        ctx.shadowBlur = 12 + progress * 14;
      }

      // Tile body
      ctx.fillStyle = isCracking ? "#2b213a" : "#16354d";
      ctx.strokeStyle = isCracking ? (progress > 0.6 ? "#ff4d9e" : "#ffbe0b") : "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(0, 0, tile.width, tile.height, 4);
      ctx.fill();
      ctx.stroke();

      // Progressive crack lines during countdown
      if (isCracking) {
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(tile.width * 0.25, 0);
        ctx.lineTo(tile.width * 0.32, tile.height * 0.55);
        ctx.lineTo(tile.width * 0.22, tile.height);
        if (progress > 0.4) {
          ctx.moveTo(tile.width * 0.65, 0);
          ctx.lineTo(tile.width * 0.58, tile.height * 0.6);
          ctx.lineTo(tile.width * 0.7, tile.height);
        }
        ctx.stroke();
      }

      ctx.restore();
    }
  }
}
