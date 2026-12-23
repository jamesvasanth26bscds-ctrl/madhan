/**
 * Level 1 Step-by-Step Tutorial
 * Guides the player through movement, grabbing/connecting chains,
 * rotating capstans, controlling tension, and hauling the barge to its destination.
 */

export class TutorialSystem {
  constructor() {
    this.steps = [
      {
        title: "1. Movement",
        instruction: "Use WASD or Arrow Keys to walk, Shift to run, and W / Up / Space to jump.",
      },
      {
        title: "2. Grab & Connect Chain",
        instruction: "Approach a Capstan or Chain Coupling and press E, or click & drag a Capstan.",
      },
      {
        title: "3. Rotate Capstans",
        instruction: "Press E near a Capstan (or drag it with the mouse) to crank the ratchet gear.",
      },
      {
        title: "4. Control Tension",
        instruction: "Use [ / ] keys or the Mouse Wheel to adjust anchor chain tension.",
      },
      {
        title: "5. Haul Barge to Destination",
        instruction: "Keep the chain connected and crank the capstan to haul ORE-01 to the East Dock!",
      },
    ];

    this.currentStep = 0;
    this.completed = false;
    this.initialTension = null;
    this.destinationX = 1080;
  }

  /**
   * Check completion criteria for the active tutorial step.
   * @param {object} context
   */
  update({ player, capstan, barges, keys }) {
    if (this.completed) return;

    if (this.initialTension === null) {
      this.initialTension = capstan.tension;
    }

    switch (this.currentStep) {
      case 0: // Movement
        if (Math.abs(player.vx) > 40 || !player.isGrounded) {
          this.advance();
        }
        break;
      case 1: // Grab & Connect Chain
        if (capstan.dragNode || (capstan.nearbyNode && (keys.has("KeyE") || keys.has("KeyF")))) {
          this.advance();
        }
        break;
      case 2: // Rotate Capstans
        if (Math.abs(capstan.angularVelocity) > 1.2 || capstan.dragNode) {
          this.advance();
        }
        break;
      case 3: // Control Tension
        if (Math.abs(capstan.tension - this.initialTension) > 0.04) {
          this.advance();
        }
        break;
      case 4: { // Haul Barge to Destination
        const barge = barges.barges[0];
        if (barge && barge.x >= this.destinationX - 40) {
          this.completed = true;
        }
        break;
      }
    }
  }

  advance() {
    if (this.currentStep < this.steps.length - 1) {
      this.currentStep += 1;
    } else {
      this.completed = true;
    }
  }

  /**
   * Render the tutorial banner and the East Dock destination marker.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} canvasWidth
   */
  render(ctx, canvasWidth) {
    // Render East Reef Dock destination marker during step 5
    if (!this.completed && this.currentStep === 4) {
      ctx.save();
      ctx.strokeStyle = "rgba(0, 245, 212, 0.7)";
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.destinationX, 155);
      ctx.lineTo(this.destinationX, 275);
      ctx.stroke();

      ctx.fillStyle = "#00f5d4";
      ctx.font = "600 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("EAST DOCK", this.destinationX, 145);
      ctx.restore();
    }

    // Top-center tutorial banner
    const boxW = 540;
    const boxH = 58;
    const x = (canvasWidth - boxW) / 2;
    const y = 16;

    ctx.save();
    ctx.fillStyle = "rgba(15, 20, 30, 0.78)";
    ctx.strokeStyle = this.completed ? "#00f5d4" : "rgba(56, 189, 248, 0.65)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, boxW, boxH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    if (this.completed) {
      ctx.fillStyle = "#00f5d4";
      ctx.font = "700 14px system-ui, sans-serif";
      ctx.fillText("Tutorial Complete!", canvasWidth / 2, y + 10);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "400 13px system-ui, sans-serif";
      ctx.fillText("ORE-01 reached the East Dock. You've mastered the capstan!", canvasWidth / 2, y + 32);
    } else {
      const step = this.steps[this.currentStep];
      ctx.fillStyle = "#38bdf8";
      ctx.font = "700 13px system-ui, sans-serif";
      ctx.fillText(`TUTORIAL — ${step.title} (${this.currentStep + 1}/${this.steps.length})`, canvasWidth / 2, y + 10);

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "400 13px system-ui, sans-serif";
      ctx.fillText(step.instruction, canvasWidth / 2, y + 31);
    }

    ctx.restore();
  }
}
