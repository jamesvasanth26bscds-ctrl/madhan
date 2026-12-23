/**
 * Professional Game HUD & Feedback System
 * Displays current level, player status, chain tension, barge progress,
 * and active countdown timers (crumbling tiles & tide barriers).
 */

export class GameHud {
  /**
   * Render the unified HUD.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} data
   */
  render(ctx, { level, state, fps, targetFps, player, capstan, barges, destinationX, crumblingTiles, tideBarriers, canvasWidth, canvasHeight }) {
    this.renderTopLeftPanel(ctx, level, state, fps, targetFps, player);
    this.renderBottomStatusPanel(ctx, capstan, barges, destinationX, crumblingTiles, tideBarriers, canvasWidth, canvasHeight);
  }

  renderTopLeftPanel(ctx, level, state, fps, targetFps, player) {
    ctx.save();
    ctx.fillStyle = "rgba(15, 20, 30, 0.78)";
    ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(16, 16, 210, 74, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "top";

    ctx.fillStyle = "#00f5d4";
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.fillText(`LEVEL ${level}  •  ${state.toUpperCase()}`, 28, 26);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.fillText(`Diver: ${player.state.toUpperCase()}`, 28, 47);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 11px system-ui, sans-serif";
    ctx.fillText(`FPS: ${fps} / ${targetFps}`, 28, 66);
    ctx.restore();
  }

  renderBottomStatusPanel(ctx, capstan, barges, destinationX, crumblingTiles, tideBarriers, canvasWidth, canvasHeight) {
    const panelW = 560;
    const panelH = 62;
    const x = (canvasWidth - panelW) / 2;
    const y = canvasHeight - panelH - 14;

    ctx.save();
    ctx.fillStyle = "rgba(15, 20, 30, 0.82)";
    ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, panelW, panelH, 8);
    ctx.fill();
    ctx.stroke();

    // 1. Chain Tension
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = capstan.isConnected ? "#00f5d4" : "#ef4444";
    ctx.font = "600 12px system-ui, sans-serif";
    const chainLabel = capstan.isConnected
      ? `Chain Tension: ${Math.round(capstan.tension * 100)}%`
      : "Chain: DISCONNECTED";
    ctx.fillText(chainLabel, x + 16, y + 12);

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(x + 16, y + 32, 160, 10);
    ctx.fillStyle = capstan.isConnected ? "#00f5d4" : "#ef4444";
    ctx.fillRect(x + 16, y + 32, 160 * capstan.tension, 10);

    // 2. Barge Progress
    const leadBarge = barges.barges[0];
    const progress = leadBarge
      ? Math.max(0, Math.min(1, leadBarge.x / (destinationX - 40)))
      : 0;
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(`Barge Progress: ${Math.round(progress * 100)}%`, x + 200, y + 12);

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(x + 200, y + 32, 160, 10);
    ctx.fillStyle = "#ffbe0b";
    ctx.fillRect(x + 200, y + 32, 160 * progress, 10);

    // 3. Active Countdown Timers (Crumbling Tiles / Tide Barriers)
    const crackingTile = crumblingTiles.active
      ? crumblingTiles.tiles.find((t) => t.state === "cracking")
      : null;
    const warningBarrier = tideBarriers.active
      ? tideBarriers.barriers.find((b) => b.state === "warning")
      : null;

    ctx.fillStyle = "#94a3b8";
    ctx.fillText("Hazard Timers:", x + 384, y + 12);

    if (crackingTile) {
      ctx.fillStyle = "#ffbe0b";
      ctx.fillText(`Tile: ${crackingTile.timer.toFixed(1)}s`, x + 384, y + 31);
    } else if (warningBarrier) {
      ctx.fillStyle = "#ff4d9e";
      ctx.fillText(`Barrier: ${warningBarrier.timer.toFixed(1)}s`, x + 384, y + 31);
    } else {
      ctx.fillStyle = "#64748b";
      ctx.fillText("All Clear", x + 384, y + 31);
    }

    ctx.restore();
  }
}
