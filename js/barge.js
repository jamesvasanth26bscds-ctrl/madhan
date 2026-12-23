/**
 * Heavy Cargo Barge System
 * Simulates heavy underwater cargo barges moving along the reef waterway
 * with mass/inertia, hydrodynamic water resistance, and capstan chain-tension hauling.
 */

export class BargeSystem {
  /**
   * @param {number} worldWidth - Logical world width
   */
  constructor(worldWidth) {
    this.worldWidth = worldWidth;
    this.time = 0;

    this.barges = [
      {
        id: "ore-barge",
        x: 260,
        baseY: 225,
        width: 150,
        height: 44,
        mass: 1800,
        dragCoeff: 0.95,
        vx: 0,
        cargoColor: "#ffbe0b",
        hullColor: "#1e293b",
        label: "ORE-01 (1.8t)",
      },
    ];
  }

  /**
   * Configure barges for Level 1 (1 barge) or Level 2 (2 heavier barges).
   * @param {number} level
   */
  setLevel(level) {
    if (level >= 2) {
      this.barges = [
        {
          id: "leviathan-barge",
          x: 200,
          baseY: 215,
          width: 175,
          height: 48,
          mass: 3200,
          dragCoeff: 1.2,
          vx: 0,
          cargoColor: "#ff4d9e",
          hullColor: "#1e293b",
          label: "LEVIATHAN-01 (3.2t)",
        },
        {
          id: "abyssal-barge",
          x: 520,
          baseY: 305,
          width: 190,
          height: 52,
          mass: 4000,
          dragCoeff: 1.35,
          vx: 0,
          cargoColor: "#00f5d4",
          hullColor: "#162436",
          label: "ABYSSAL-02 (4.0t)",
        },
      ];
    } else {
      this.barges = [
        {
          id: "ore-barge",
          x: 260,
          baseY: 225,
          width: 150,
          height: 44,
          mass: 1800,
          dragCoeff: 0.95,
          vx: 0,
          cargoColor: "#ffbe0b",
          hullColor: "#1e293b",
          label: "ORE-01 (1.8t)",
        },
      ];
    }
  }

  /**
   * Update barge physics: hauling force from capstan, shifting ocean current, and water resistance.
   * @param {number} dt - Delta time in seconds
   * @param {{isConnected: boolean, tension: number, angularVelocity: number}} capstan
   * @param {{getForce: () => number}} oceanCurrent
   */
  update(dt, capstan, oceanCurrent) {
    this.time += dt;

    // Shifting ocean current force
    const currentForce = oceanCurrent ? oceanCurrent.getForce() : 420;

    // Hauling force from capstan rotation & chain tension
    let haulForce = 0;
    if (capstan.isConnected) {
      const tensionEfficiency = 0.25 + capstan.tension * 0.95;
      haulForce = capstan.angularVelocity * 1650 * tensionEfficiency;
    }

    for (const barge of this.barges) {
      // Hydrodynamic water resistance (linear + quadratic drag)
      const dragForce = -barge.vx * barge.dragCoeff * (120 + Math.abs(barge.vx) * 1.8);

      const netForce = currentForce + haulForce + dragForce;
      const acceleration = netForce / barge.mass;

      barge.vx += acceleration * dt;
      barge.x += barge.vx * dt;

      // Wrap around the reef waterway seamlessly
      if (barge.x - barge.width / 2 > this.worldWidth + 40) {
        barge.x = -barge.width / 2 - 40;
      } else if (barge.x + barge.width / 2 < -40) {
        barge.x = this.worldWidth + barge.width / 2 + 40;
      }
    }
  }

  /**
   * Render cargo barges, wake ripples, and cargo pods.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    for (let i = 0; i < this.barges.length; i++) {
      const barge = this.barges[i];
      const bobY = Math.sin(this.time * 1.4 + i * 2.1) * 4;
      const pitch = Math.sin(this.time * 1.1 + i) * 0.025 + Math.max(-0.06, Math.min(0.06, barge.vx * 0.0005));

      ctx.save();
      ctx.translate(barge.x, barge.baseY + bobY);
      ctx.rotate(pitch);

      // Water wake behind hull
      if (Math.abs(barge.vx) > 6) {
        const wakeDir = -Math.sign(barge.vx);
        ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wakeDir * (barge.width * 0.5), 4);
        ctx.lineTo(wakeDir * (barge.width * 0.5 + 35), 0);
        ctx.moveTo(wakeDir * (barge.width * 0.48), 14);
        ctx.lineTo(wakeDir * (barge.width * 0.48 + 26), 16);
        ctx.stroke();
      }

      // Main heavy hull
      ctx.fillStyle = barge.hullColor;
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-barge.width * 0.5, -barge.height * 0.2);
      ctx.lineTo(barge.width * 0.5, -barge.height * 0.2);
      ctx.lineTo(barge.width * 0.4, barge.height * 0.45);
      ctx.lineTo(-barge.width * 0.4, barge.height * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing cargo pods on deck
      const podCount = 3;
      const podW = (barge.width * 0.68) / podCount;
      for (let p = 0; p < podCount; p++) {
        const px = -barge.width * 0.34 + p * (podW + 4);
        ctx.save();
        ctx.shadowColor = barge.cargoColor;
        ctx.shadowBlur = 10;
        ctx.fillStyle = barge.cargoColor;
        ctx.beginPath();
        ctx.roundRect(px, -barge.height * 0.62, podW - 4, barge.height * 0.42, 4);
        ctx.fill();
        ctx.restore();
      }

      // Barge label
      ctx.fillStyle = "rgba(226, 232, 240, 0.75)";
      ctx.font = "600 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(barge.label, 0, barge.height * 0.22);

      ctx.restore();
    }
  }
}
