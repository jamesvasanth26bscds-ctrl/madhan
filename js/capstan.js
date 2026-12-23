/**
 * Atoll-Current Capstan System
 * Two rotating capstan nodes connected by interlocking anchor chains,
 * featuring ratchet-driven rotation, pawl-and-gear mechanics, and player interaction.
 */

export class CapstanSystem {
  /**
   * @param {number} groundY - Y coordinate of the reef shelf surface
   */
  constructor(groundY) {
    this.groundY = groundY;
    this.time = 0;

    // Two capstan nodes on the reef shelf
    this.nodes = [
      { id: "west", x: 340, y: groundY - 48, radius: 28, teeth: 12 },
      { id: "east", x: 940, y: groundY - 54, radius: 28, teeth: 12 },
    ];

    // Shared mechanical state (linked by the anchor chain)
    this.angle = 0;
    this.angularVelocity = 0;
    this.chainOffset = 0;
    this.ratchetStep = (Math.PI * 2) / 12;
    this.pawlBounce = 0;
    this.lastToothIndex = 0;

    // Chain control state
    this.isConnected = true;
    this.tension = 0.55; // 0.1 (loose) to 1.0 (taut)
    this.dragNode = null;
    this.lastDragAngle = 0;

    // Interaction state
    this.interactRange = 75;
    this.nearbyNode = null;
    this.interactCooldown = 0;
  }

  /**
   * Adjust chain tension within [0.1, 1.0].
   * @param {number} delta
   */
  adjustTension(delta) {
    this.tension = Math.max(0.1, Math.min(1.0, this.tension + delta));
  }

  /**
   * Toggle whether the anchor chain connects the two capstan nodes.
   */
  toggleConnection() {
    this.isConnected = !this.isConnected;
  }

  /**
   * Handle mouse press in logical canvas coordinates.
   */
  onMouseDown(mx, my) {
    for (const node of this.nodes) {
      if (Math.hypot(mx - node.x, my - node.y) <= node.radius + 14) {
        this.dragNode = node;
        this.lastDragAngle = Math.atan2(my - node.y, mx - node.x);
        return true;
      }
    }
    return false;
  }

  /**
   * Handle mouse drag to grab and rotate a capstan node.
   */
  onMouseMove(mx, my) {
    if (!this.dragNode) return;
    const currentAngle = Math.atan2(my - this.dragNode.y, mx - this.dragNode.x);
    let deltaAngle = currentAngle - this.lastDragAngle;
    if (deltaAngle > Math.PI) deltaAngle -= Math.PI * 2;
    if (deltaAngle < -Math.PI) deltaAngle += Math.PI * 2;

    this.angle += deltaAngle;
    this.chainOffset += deltaAngle * 28;
    this.angularVelocity = deltaAngle * 20;
    this.lastDragAngle = currentAngle;
  }

  /**
   * Release grabbed capstan node.
   */
  onMouseUp() {
    this.dragNode = null;
  }

  /**
   * Configure capstan nodes for Level 1 (2 nodes) or Level 2 (3 interconnected nodes).
   * @param {number} level
   */
  setLevel(level) {
    if (level >= 2) {
      this.nodes = [
        { id: "west", x: 250, y: this.groundY - 48, radius: 28, teeth: 12 },
        { id: "center", x: 640, y: this.groundY - 58, radius: 30, teeth: 12 },
        { id: "east", x: 1030, y: this.groundY - 50, radius: 28, teeth: 12 },
      ];
    } else {
      this.nodes = [
        { id: "west", x: 340, y: this.groundY - 48, radius: 28, teeth: 12 },
        { id: "east", x: 940, y: this.groundY - 54, radius: 28, teeth: 12 },
      ];
    }
    this.angle = 0;
    this.angularVelocity = 0;
  }
  /**
   * Trigger a ratchet crank impulse on the capstan system.
   */
  crank() {
    this.angularVelocity += 3.6;
  }

  /**
   * Update ratchet mechanics, chain movement, and player proximity.
   * @param {number} dt - Delta time in seconds
   * @param {{x: number, y: number}} player - Player position
   * @param {Set<string>} keys - Pressed keys
   */
  update(dt, player, keys) {
    this.time += dt;
    if (this.interactCooldown > 0) {
      this.interactCooldown = Math.max(0, this.interactCooldown - dt);
    }

    // Check player proximity to either capstan node
    this.nearbyNode = null;
    for (const node of this.nodes) {
      const dx = player.x - node.x;
      const dy = (player.y - 30) - node.y;
      if (Math.hypot(dx, dy) <= this.interactRange) {
        this.nearbyNode = node;
        break;
      }
    }

    // Player interaction (E or F) cranks the capstan
    if (this.nearbyNode && (keys.has("KeyE") || keys.has("KeyF")) && this.interactCooldown <= 0) {
      this.crank();
      this.interactCooldown = 0.25;
    }

    // Keyboard chain tension controls ([ / ] or - / =)
    if (keys.has("BracketLeft") || keys.has("Minus")) {
      this.adjustTension(-0.45 * dt);
    }
    if (keys.has("BracketRight") || keys.has("Equal")) {
      this.adjustTension(0.45 * dt);
    }

    // Skip ambient/damping integration while actively mouse-grabbed
    if (!this.dragNode) {
      // Gentle ambient atoll-current torque
      const currentTorque = 0.35 + Math.sin(this.time * 1.1) * 0.15;
      this.angularVelocity += currentTorque * dt;

      // Mechanical damping (water resistance + gear friction)
      this.angularVelocity *= Math.pow(0.18, dt);

      // Advance rotation
      this.angle += this.angularVelocity * dt;
      this.chainOffset += this.angularVelocity * 28 * dt;
    }

    // Detect ratchet tooth click for pawl bounce animation
    const currentToothIndex = Math.floor(this.angle / this.ratchetStep);
    if (currentToothIndex !== this.lastToothIndex) {
      this.lastToothIndex = currentToothIndex;
      this.pawlBounce = 1;
    }
    this.pawlBounce = Math.max(0, this.pawlBounce - dt * 6);
  }

  /**
   * Render anchor chains, capstan pedestals, rotating ratchet gears, and interaction prompt.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    this.renderAnchorChains(ctx);
    for (const node of this.nodes) {
      this.renderCapstanNode(ctx, node);
    }

    if (this.nearbyNode) {
      this.renderInteractPrompt(ctx, this.nearbyNode);
    }
  }

  renderAnchorChains(ctx) {
    // Vertical anchor chains descending into the reef shelf
    for (const node of this.nodes) {
      this.drawChainSegment(ctx, node.x, node.y + 18, node.x, this.groundY + 18, 0, 0);
    }

    // Interconnected catenary anchor chains between adjacent capstan nodes
    if (this.isConnected) {
      const sag = (1 - this.tension) * 78;
      for (let i = 0; i < this.nodes.length - 1; i++) {
        const a = this.nodes[i];
        const b = this.nodes[i + 1];
        this.drawChainSegment(ctx, a.x, a.y + 6, b.x, b.y + 6, sag, this.chainOffset);
      }
    }
  }

  /**
   * Draw an interlocking chain along a quadratic curve.
   */
  drawChainSegment(ctx, x1, y1, x2, y2, sag, offset) {
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2 + sag;
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const linkSpacing = 14;
    const count = Math.max(2, Math.floor(dist / linkSpacing));

    ctx.save();
    for (let i = 0; i <= count; i++) {
      const rawT = (i + ((offset / linkSpacing) % 1)) / count;
      const t = Math.max(0, Math.min(1, rawT));
      const inv = 1 - t;

      const px = inv * inv * x1 + 2 * inv * t * cx + t * t * x2;
      const py = inv * inv * y1 + 2 * inv * t * cy + t * t * y2;

      // Tangent for link orientation
      const tx = 2 * inv * (cx - x1) + 2 * t * (x2 - cx);
      const ty = 2 * inv * (cy - y1) + 2 * t * (y2 - cy);
      const linkAngle = Math.atan2(ty, tx);

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(linkAngle);
      ctx.strokeStyle = i % 2 === 0 ? "#475569" : "#64748b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-6, -3.5, 12, 7, 3.5);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  renderCapstanNode(ctx, node) {
    ctx.save();
    ctx.translate(node.x, node.y);

    // Pedestal base anchored to reef
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.moveTo(-22, this.groundY - node.y + 6);
    ctx.lineTo(-14, 12);
    ctx.lineTo(14, 12);
    ctx.lineTo(22, this.groundY - node.y + 6);
    ctx.closePath();
    ctx.fill();

    // Rotating ratchet gear wheel
    ctx.save();
    ctx.rotate(this.angle);

    // Gear teeth
    ctx.fillStyle = "#334155";
    for (let i = 0; i < node.teeth; i++) {
      const a = (i / node.teeth) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillRect(-4, -node.radius - 6, 8, 8);
      ctx.restore();
    }

    // Outer drum
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#00f5d4";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, node.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Spokes
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (node.radius - 4), Math.sin(a) * (node.radius - 4));
      ctx.stroke();
    }

    // Glowing center hub
    ctx.shadowColor = "#00f5d4";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#00f5d4";
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Ratchet pawl (clicks as teeth pass)
    ctx.save();
    ctx.translate(node.radius + 4, -node.radius * 0.55);
    ctx.rotate(-0.35 - this.pawlBounce * 0.28);
    ctx.fillStyle = "#94a3b8";
    ctx.beginPath();
    ctx.roundRect(-14, -3, 16, 6, 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  renderInteractPrompt(ctx, node) {
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.strokeStyle = "#00f5d4";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(node.x - 95, node.y - 78, 190, 42, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("E: Crank | C: Connect/Drop", node.x, node.y - 64);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 11px system-ui, sans-serif";
    ctx.fillText(
      `Tension: ${Math.round(this.tension * 100)}% ([ / ] or Wheel)`,
      node.x,
      node.y - 47
    );
    ctx.restore();
  }
}
