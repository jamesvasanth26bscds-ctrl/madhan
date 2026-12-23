/**
 * Bioluminescent Underwater Reef Shelf Environment
 * Renders layered ocean background, distant silhouettes, animated water currents,
 * rocky reef shelf, coral formations, swaying glowing plants, and rising bubbles.
 */

export class ReefEnvironment {
  /**
   * @param {number} width - Logical canvas width
   * @param {number} height - Logical canvas height
   * @param {number} groundY - Base Y coordinate of the reef shelf
   */
  constructor(width, height, groundY) {
    this.width = width;
    this.height = height;
    this.groundY = groundY;
    this.time = 0;

    this.lightRays = this.createLightRays();
    this.currentRibbons = this.createCurrentRibbons();
    this.plankton = this.createPlankton(55);
    this.bubbles = this.createBubbles(32);
    this.rocks = this.createRocks();
    this.corals = this.createCorals();
    this.plants = this.createPlants();
  }

  /**
   * @returns {Array<{x: number, width: number, alpha: number, speed: number, phase: number}>}
   */
  createLightRays() {
    return [
      { x: 180, width: 110, alpha: 0.055, speed: 0.4, phase: 0 },
      { x: 470, width: 160, alpha: 0.045, speed: 0.3, phase: 1.5 },
      { x: 820, width: 130, alpha: 0.05, speed: 0.35, phase: 3.1 },
      { x: 1090, width: 95, alpha: 0.04, speed: 0.45, phase: 4.4 },
    ];
  }

  /**
   * @returns {Array<{y: number, amplitude: number, frequency: number, speed: number, length: number, offset: number, color: string}>}
   */
  createCurrentRibbons() {
    return [
      { y: 140, amplitude: 14, frequency: 0.012, speed: 38, length: 340, offset: 0, color: "rgba(56, 189, 248, 0.14)" },
      { y: 240, amplitude: 18, frequency: 0.01, speed: 28, length: 420, offset: 480, color: "rgba(45, 212, 191, 0.12)" },
      { y: 340, amplitude: 12, frequency: 0.015, speed: 46, length: 280, offset: 900, color: "rgba(129, 140, 248, 0.11)" },
      { y: 450, amplitude: 16, frequency: 0.011, speed: 32, length: 360, offset: 220, color: "rgba(34, 211, 238, 0.12)" },
    ];
  }

  /**
   * @param {number} count
   */
  createPlankton(count) {
    const colors = ["#00f5d4", "#38bdf8", "#a855f7", "#f472b6"];
    const items = [];
    for (let i = 0; i < count; i++) {
      items.push({
        x: Math.random() * this.width,
        y: Math.random() * (this.groundY - 20),
        radius: 1 + Math.random() * 2.2,
        speedX: 10 + Math.random() * 22,
        bobAmp: 4 + Math.random() * 8,
        bobSpeed: 0.8 + Math.random() * 1.5,
        phase: Math.random() * Math.PI * 2,
        color: colors[i % colors.length],
      });
    }
    return items;
  }

  /**
   * @param {number} count
   */
  createBubbles(count) {
    const items = [];
    for (let i = 0; i < count; i++) {
      items.push({
        x: Math.random() * this.width,
        y: Math.random() * this.groundY,
        radius: 2 + Math.random() * 5.5,
        speedY: 22 + Math.random() * 40,
        wobbleAmp: 6 + Math.random() * 10,
        wobbleSpeed: 1.5 + Math.random() * 2,
        phase: Math.random() * Math.PI * 2,
      });
    }
    return items;
  }

  createRocks() {
    return [
      { x: 90, width: 120, height: 42, color: "#13293d", highlight: "#1e425e" },
      { x: 340, width: 95, height: 32, color: "#102436", highlight: "#1b3a54" },
      { x: 640, width: 145, height: 50, color: "#13293d", highlight: "#1e425e" },
      { x: 940, width: 110, height: 38, color: "#102436", highlight: "#1b3a54" },
      { x: 1160, width: 130, height: 46, color: "#13293d", highlight: "#1e425e" },
    ];
  }

  /**
   * Return AABB colliders for solid reef rock formations.
   * @returns {Array<{x: number, y: number, width: number, height: number}>}
   */
  getPlatformColliders() {
    return this.rocks.map((rock) => ({
      x: rock.x - rock.width * 0.4,
      y: this.groundY - rock.height * 0.85,
      width: rock.width * 0.8,
      height: rock.height * 0.85,
    }));
  }

  createCorals() {
    return [
      { type: "branch", x: 140, y: this.groundY - 28, scale: 1.0, color: "#ff4d9e", glow: "rgba(255, 77, 158, 0.45)" },
      { type: "tube", x: 260, y: this.groundY, scale: 0.9, color: "#00f5d4", glow: "rgba(0, 245, 212, 0.45)" },
      { type: "fan", x: 520, y: this.groundY, scale: 1.1, color: "#9b5de5", glow: "rgba(155, 93, 229, 0.45)" },
      { type: "branch", x: 700, y: this.groundY - 34, scale: 1.15, color: "#38bdf8", glow: "rgba(56, 189, 248, 0.45)" },
      { type: "tube", x: 860, y: this.groundY, scale: 1.0, color: "#ffbe0b", glow: "rgba(255, 190, 11, 0.4)" },
      { type: "fan", x: 1050, y: this.groundY - 14, scale: 0.95, color: "#00f5d4", glow: "rgba(0, 245, 212, 0.45)" },
      { type: "branch", x: 1190, y: this.groundY - 32, scale: 0.85, color: "#f472b6", glow: "rgba(244, 114, 182, 0.45)" },
    ];
  }

  createPlants() {
    return [
      { x: 60, blades: 4, height: 120, color: "#00f5d4", tipColor: "#a7f3d0", phase: 0.2 },
      { x: 310, blades: 3, height: 95, color: "#38bdf8", tipColor: "#bae6fd", phase: 1.1 },
      { x: 430, blades: 5, height: 135, color: "#2dd4bf", tipColor: "#99f6e4", phase: 2.0 },
      { x: 600, blades: 3, height: 85, color: "#a855f7", tipColor: "#e9d5ff", phase: 2.9 },
      { x: 790, blades: 4, height: 125, color: "#00f5d4", tipColor: "#a7f3d0", phase: 0.7 },
      { x: 990, blades: 4, height: 105, color: "#38bdf8", tipColor: "#bae6fd", phase: 1.8 },
      { x: 1130, blades: 3, height: 90, color: "#2dd4bf", tipColor: "#99f6e4", phase: 3.4 },
    ];
  }

  /**
   * Advance animated environment elements.
   * @param {number} dt - Delta time in seconds
   */
  update(dt) {
    this.time += dt;

    // Update drifting bioluminescent plankton
    for (const p of this.plankton) {
      p.x += p.speedX * dt;
      if (p.x > this.width + 10) {
        p.x = -10;
        p.y = Math.random() * (this.groundY - 20);
      }
    }

    // Update rising bubbles
    for (const b of this.bubbles) {
      b.y -= b.speedY * dt;
      if (b.y < -15) {
        b.y = this.groundY + Math.random() * 20;
        b.x = Math.random() * this.width;
      }
    }
  }

  /**
   * Render all environment layers in back-to-front order.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    this.renderOceanBackground(ctx);
    this.renderLightRays(ctx);
    this.renderDistantReef(ctx);
    this.renderWaterCurrents(ctx);
    this.renderPlankton(ctx);
    this.renderReefShelf(ctx);
    this.renderRocks(ctx);
    this.renderCorals(ctx);
    this.renderPlants(ctx);
    this.renderBubbles(ctx);
  }

  renderOceanBackground(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, "#030d1a");
    grad.addColorStop(0.45, "#061a2e");
    grad.addColorStop(0.85, "#09263d");
    grad.addColorStop(1, "#051422");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  renderLightRays(ctx) {
    ctx.save();
    for (const ray of this.lightRays) {
      const sway = Math.sin(this.time * ray.speed + ray.phase) * 28;
      const topX = ray.x + sway;
      const bottomX = topX + 90;

      const grad = ctx.createLinearGradient(topX, 0, bottomX, this.groundY);
      grad.addColorStop(0, `rgba(56, 189, 248, ${ray.alpha})`);
      grad.addColorStop(0.7, `rgba(0, 245, 212, ${ray.alpha * 0.35})`);
      grad.addColorStop(1, "rgba(0, 245, 212, 0)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(topX - ray.width * 0.35, 0);
      ctx.lineTo(topX + ray.width * 0.35, 0);
      ctx.lineTo(bottomX + ray.width * 0.85, this.groundY);
      ctx.lineTo(bottomX - ray.width * 0.55, this.groundY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  renderDistantReef(ctx) {
    // Far silhouette ridge
    ctx.fillStyle = "#081f33";
    ctx.beginPath();
    ctx.moveTo(0, this.groundY);
    ctx.lineTo(0, this.groundY - 95);
    ctx.quadraticCurveTo(160, this.groundY - 140, 320, this.groundY - 85);
    ctx.quadraticCurveTo(500, this.groundY - 165, 690, this.groundY - 90);
    ctx.quadraticCurveTo(880, this.groundY - 150, 1060, this.groundY - 75);
    ctx.quadraticCurveTo(1180, this.groundY - 120, this.width, this.groundY - 80);
    ctx.lineTo(this.width, this.groundY);
    ctx.closePath();
    ctx.fill();

    // Mid-distance ridge
    ctx.fillStyle = "#0b2840";
    ctx.beginPath();
    ctx.moveTo(0, this.groundY);
    ctx.lineTo(0, this.groundY - 55);
    ctx.quadraticCurveTo(210, this.groundY - 90, 420, this.groundY - 45);
    ctx.quadraticCurveTo(640, this.groundY - 105, 860, this.groundY - 50);
    ctx.quadraticCurveTo(1080, this.groundY - 95, this.width, this.groundY - 45);
    ctx.lineTo(this.width, this.groundY);
    ctx.closePath();
    ctx.fill();
  }

  renderWaterCurrents(ctx) {
    ctx.save();
    ctx.lineCap = "round";

    for (const ribbon of this.currentRibbons) {
      const startX = ((this.time * ribbon.speed + ribbon.offset) % (this.width + ribbon.length)) - ribbon.length;
      ctx.strokeStyle = ribbon.color;
      ctx.lineWidth = 3;
      ctx.beginPath();

      const steps = 24;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = startX + t * ribbon.length;
        const y = ribbon.y + Math.sin(x * ribbon.frequency + this.time * 2.2) * ribbon.amplitude;
        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  renderPlankton(ctx) {
    ctx.save();
    for (const p of this.plankton) {
      const bobY = p.y + Math.sin(this.time * p.bobSpeed + p.phase) * p.bobAmp;
      const pulse = 0.55 + 0.45 * Math.sin(this.time * 2.5 + p.phase);

      ctx.globalAlpha = pulse;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, bobY, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderReefShelf(ctx) {
    const shelfGrad = ctx.createLinearGradient(0, this.groundY - 12, 0, this.height);
    shelfGrad.addColorStop(0, "#15324a");
    shelfGrad.addColorStop(0.25, "#0e2235");
    shelfGrad.addColorStop(1, "#06111c");

    ctx.fillStyle = shelfGrad;
    ctx.beginPath();
    ctx.moveTo(0, this.groundY);
    ctx.quadraticCurveTo(220, this.groundY - 14, 440, this.groundY + 4);
    ctx.quadraticCurveTo(700, this.groundY - 10, 960, this.groundY + 6);
    ctx.quadraticCurveTo(1140, this.groundY - 12, this.width, this.groundY);
    ctx.lineTo(this.width, this.height);
    ctx.lineTo(0, this.height);
    ctx.closePath();
    ctx.fill();

    // Subtle bioluminescent rim along the shelf edge
    ctx.save();
    ctx.strokeStyle = "rgba(0, 245, 212, 0.25)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, this.groundY);
    ctx.quadraticCurveTo(220, this.groundY - 14, 440, this.groundY + 4);
    ctx.quadraticCurveTo(700, this.groundY - 10, 960, this.groundY + 6);
    ctx.quadraticCurveTo(1140, this.groundY - 12, this.width, this.groundY);
    ctx.stroke();
    ctx.restore();
  }

  renderRocks(ctx) {
    for (const rock of this.rocks) {
      ctx.fillStyle = rock.color;
      ctx.beginPath();
      ctx.moveTo(rock.x - rock.width * 0.5, this.groundY + 8);
      ctx.lineTo(rock.x - rock.width * 0.35, this.groundY - rock.height * 0.75);
      ctx.lineTo(rock.x + rock.width * 0.05, this.groundY - rock.height);
      ctx.lineTo(rock.x + rock.width * 0.4, this.groundY - rock.height * 0.6);
      ctx.lineTo(rock.x + rock.width * 0.5, this.groundY + 8);
      ctx.closePath();
      ctx.fill();

      // Rock top highlight
      ctx.fillStyle = rock.highlight;
      ctx.beginPath();
      ctx.moveTo(rock.x - rock.width * 0.35, this.groundY - rock.height * 0.75);
      ctx.lineTo(rock.x + rock.width * 0.05, this.groundY - rock.height);
      ctx.lineTo(rock.x + rock.width * 0.22, this.groundY - rock.height * 0.78);
      ctx.lineTo(rock.x - rock.width * 0.1, this.groundY - rock.height * 0.65);
      ctx.closePath();
      ctx.fill();
    }
  }

  renderCorals(ctx) {
    for (const coral of this.corals) {
      ctx.save();
      ctx.translate(coral.x, coral.y);
      ctx.scale(coral.scale, coral.scale);
      ctx.shadowColor = coral.glow;
      ctx.shadowBlur = 14;

      if (coral.type === "branch") {
        this.drawBranchCoral(ctx, coral.color);
      } else if (coral.type === "tube") {
        this.drawTubeCoral(ctx, coral.color);
      } else if (coral.type === "fan") {
        this.drawFanCoral(ctx, coral.color);
      }

      ctx.restore();
    }
  }

  drawBranchCoral(ctx, color) {
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    ctx.lineWidth = 7;

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -34);
    ctx.lineTo(-18, -58);
    ctx.moveTo(0, -34);
    ctx.lineTo(16, -54);
    ctx.moveTo(-10, -48);
    ctx.lineTo(-6, -68);
    ctx.moveTo(10, -46);
    ctx.lineTo(24, -66);
    ctx.stroke();
  }

  drawTubeCoral(ctx, color) {
    const tubes = [
      { x: -14, h: 36, w: 9 },
      { x: -2, h: 52, w: 11 },
      { x: 12, h: 42, w: 9 },
    ];
    for (const t of tubes) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(t.x - t.w / 2, -t.h, t.w, t.h, [4, 4, 0, 0]);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.ellipse(t.x, -t.h + 2, t.w * 0.35, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  drawFanCoral(ctx, color) {
    const sway = Math.sin(this.time * 1.4) * 3;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";

    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(i * 6, -28, i * 11 + sway, -54 + Math.abs(i) * 4);
      ctx.stroke();
    }
  }

  renderPlants(ctx) {
    ctx.save();
    ctx.lineCap = "round";

    for (const plant of this.plants) {
      for (let i = 0; i < plant.blades; i++) {
        const offsetX = (i - (plant.blades - 1) / 2) * 10;
        const bladeHeight = plant.height * (0.75 + (i % 2) * 0.25);
        const sway = Math.sin(this.time * 1.8 + plant.phase + i * 0.6) * 16;

        const grad = ctx.createLinearGradient(
          plant.x + offsetX,
          this.groundY,
          plant.x + offsetX + sway,
          this.groundY - bladeHeight
        );
        grad.addColorStop(0, "#0b3b49");
        grad.addColorStop(0.65, plant.color);
        grad.addColorStop(1, plant.tipColor);

        ctx.strokeStyle = grad;
        ctx.lineWidth = 5;
        ctx.shadowColor = plant.color;
        ctx.shadowBlur = 10;

        ctx.beginPath();
        ctx.moveTo(plant.x + offsetX, this.groundY + 4);
        ctx.quadraticCurveTo(
          plant.x + offsetX + sway * 0.4,
          this.groundY - bladeHeight * 0.5,
          plant.x + offsetX + sway,
          this.groundY - bladeHeight
        );
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  renderBubbles(ctx) {
    ctx.save();
    for (const b of this.bubbles) {
      const wobbleX = b.x + Math.sin(this.time * b.wobbleSpeed + b.phase) * b.wobbleAmp;

      ctx.strokeStyle = "rgba(186, 230, 253, 0.55)";
      ctx.fillStyle = "rgba(186, 230, 253, 0.12)";
      ctx.lineWidth = 1.2;

      ctx.beginPath();
      ctx.arc(wobbleX, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Specular highlight
      ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
      ctx.beginPath();
      ctx.arc(wobbleX - b.radius * 0.3, b.y - b.radius * 0.3, b.radius * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
