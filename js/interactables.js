/**
 * Interactive Objects System
 * Manages anchor points, mechanical levers, chain connection points, and switches
 * on the reef shelf, displaying proximity interaction instructions.
 */

export class InteractableSystem {
  /**
   * @param {number} groundY - Y coordinate of the reef shelf surface
   */
  constructor(groundY) {
    this.groundY = groundY;
    this.interactRange = 64;
    this.cooldown = 0;
    this.nearbyObject = null;

    this.objects = [
      {
        id: "anchor-west",
        type: "anchor",
        label: "West Anchor Point",
        x: 180,
        y: groundY,
        active: false,
        actionText: (obj) => (obj.active ? "E: Release Anchor" : "E: Lock Anchor"),
      },
      {
        id: "lever-gear",
        type: "lever",
        label: "Haul Gear Lever",
        x: 490,
        y: groundY,
        active: false,
        actionText: (obj) => (obj.active ? "E: Shift to Standard" : "E: Shift to High Gear"),
      },
      {
        id: "chain-coupling",
        type: "coupling",
        label: "Chain Connection Point",
        x: 640,
        y: groundY,
        active: true,
        actionText: (obj) => (obj.active ? "E: Uncouple Chain" : "E: Connect Chain"),
      },
      {
        id: "beacon-switch",
        type: "switch",
        label: "Reef Beacon Switch",
        x: 800,
        y: groundY,
        active: true,
        actionText: (obj) => (obj.active ? "E: Beacon Off" : "E: Beacon On"),
      },
      {
        id: "anchor-east",
        type: "anchor",
        label: "East Anchor Point",
        x: 1100,
        y: groundY,
        active: false,
        actionText: (obj) => (obj.active ? "E: Release Anchor" : "E: Lock Anchor"),
      },
    ];
  }

  /**
   * Update proximity detection and handle player interactions.
   * @param {number} dt
   * @param {{x: number, y: number}} player
   * @param {Set<string>} keys
   * @param {{isConnected: boolean, toggleConnection: () => void, adjustTension: (d: number) => void}} capstan
   */
  update(dt, player, keys, capstan) {
    if (this.cooldown > 0) {
      this.cooldown = Math.max(0, this.cooldown - dt);
    }

    // Sync chain coupling state with capstan
    const coupling = this.objects.find((o) => o.id === "chain-coupling");
    if (coupling) {
      coupling.active = capstan.isConnected;
    }

    // Find closest interactive object within range
    this.nearbyObject = null;
    let bestDist = this.interactRange;
    for (const obj of this.objects) {
      const dist = Math.hypot(player.x - obj.x, player.y - obj.y);
      if (dist <= bestDist) {
        bestDist = dist;
        this.nearbyObject = obj;
      }
    }

    // Trigger interaction
    if (this.nearbyObject && (keys.has("KeyE") || keys.has("KeyF")) && this.cooldown <= 0) {
      this.triggerObject(this.nearbyObject, capstan);
      this.cooldown = 0.28;
    }
  }

  triggerObject(obj, capstan) {
    if (obj.type === "coupling") {
      capstan.toggleConnection();
      obj.active = capstan.isConnected;
    } else if (obj.type === "lever") {
      obj.active = !obj.active;
      capstan.adjustTension(obj.active ? 0.25 : -0.25);
    } else {
      obj.active = !obj.active;
    }
  }

  /**
   * Render all interactive objects and proximity prompt.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    for (const obj of this.objects) {
      if (obj.type === "anchor") {
        this.renderAnchorPoint(ctx, obj);
      } else if (obj.type === "lever") {
        this.renderLever(ctx, obj);
      } else if (obj.type === "coupling") {
        this.renderCoupling(ctx, obj);
      } else if (obj.type === "switch") {
        this.renderSwitch(ctx, obj);
      }
    }

    if (this.nearbyObject) {
      this.renderPrompt(ctx, this.nearbyObject);
    }
  }

  renderAnchorPoint(ctx, obj) {
    ctx.save();
    ctx.translate(obj.x, obj.y);
    ctx.fillStyle = "#334155";
    ctx.fillRect(-14, -10, 28, 10);

    ctx.strokeStyle = obj.active ? "#ffbe0b" : "#64748b";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -18, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  renderLever(ctx, obj) {
    ctx.save();
    ctx.translate(obj.x, obj.y);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-12, -10, 24, 10);

    ctx.rotate(obj.active ? 0.45 : -0.45);
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(0, -34);
    ctx.stroke();

    ctx.fillStyle = obj.active ? "#00f5d4" : "#f472b6";
    ctx.beginPath();
    ctx.arc(0, -36, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  renderCoupling(ctx, obj) {
    ctx.save();
    ctx.translate(obj.x, obj.y);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-16, -12, 32, 12);

    ctx.fillStyle = obj.active ? "#00f5d4" : "#ef4444";
    ctx.beginPath();
    ctx.arc(0, -18, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  renderSwitch(ctx, obj) {
    ctx.save();
    ctx.translate(obj.x, obj.y);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-10, -28, 20, 28);

    ctx.save();
    if (obj.active) {
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 14;
    }
    ctx.fillStyle = obj.active ? "#38bdf8" : "#475569";
    ctx.beginPath();
    ctx.arc(0, -18, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  renderPrompt(ctx, obj) {
    const text = obj.actionText(obj);
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(obj.x - 86, obj.y - 82, 172, 38, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(obj.label, obj.x, obj.y - 70);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.fillText(text, obj.x, obj.y - 54);
    ctx.restore();
  }
}
