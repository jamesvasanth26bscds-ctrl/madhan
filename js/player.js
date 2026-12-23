/**
 * Player Character - 2D Side-View Underwater Explorer
 * Supports walking, running, idle, jumping, falling, and interaction animations
 * with WASD and Arrow key controls.
 */

export const PlayerState = Object.freeze({
  IDLE: "idle",
  WALKING: "walking",
  RUNNING: "running",
  JUMPING: "jumping",
  FALLING: "falling",
  INTERACTING: "interacting",
});

export class Player {
  /**
   * @param {number} x - Initial X position
   * @param {number} groundY - Y coordinate of the reef shelf surface
   * @param {number} worldWidth - Logical world width for horizontal bounds
   */
  constructor(x, groundY, worldWidth) {
    this.x = x;
    this.groundY = groundY;
    this.y = groundY;
    this.worldWidth = worldWidth;

    this.width = 36;
    this.height = 68;

    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // 1 = right, -1 = left
    this.isGrounded = true;

    // Movement tuning (underwater feel)
    this.walkSpeed = 200;
    this.runSpeed = 340;
    this.jumpVelocity = -540;
    this.gravity = 1150;

    // Animation state
    this.state = PlayerState.IDLE;
    this.animTime = 0;
    this.interactTimer = 0;
    this.interactDuration = 0.45;
  }

  /**
   * Update player physics, input, and animation state.
   * @param {number} dt - Delta time in seconds
   * @param {Set<string>} keys - Currently pressed key codes
   */
  update(dt, keys) {
    this.animTime += dt;

    // Handle interaction trigger (E or F)
    if ((keys.has("KeyE") || keys.has("KeyF")) && this.interactTimer <= 0 && this.isGrounded) {
      this.interactTimer = this.interactDuration;
    }

    if (this.interactTimer > 0) {
      this.interactTimer = Math.max(0, this.interactTimer - dt);
    }

    // Horizontal input (WASD + Arrow keys)
    const moveLeft = keys.has("KeyA") || keys.has("ArrowLeft");
    const moveRight = keys.has("KeyD") || keys.has("ArrowRight");
    const isRunning = keys.has("ShiftLeft") || keys.has("ShiftRight");
    const jumpPressed = keys.has("KeyW") || keys.has("ArrowUp") || keys.has("Space");

    let moveDir = 0;
    if (moveLeft) moveDir -= 1;
    if (moveRight) moveDir += 1;

    if (moveDir !== 0 && this.interactTimer <= 0) {
      this.facing = moveDir;
      const speed = isRunning ? this.runSpeed : this.walkSpeed;
      this.vx = moveDir * speed;
    } else {
      this.vx = 0;
    }

    // Jump
    if (jumpPressed && this.isGrounded && this.interactTimer <= 0) {
      this.vy = this.jumpVelocity;
      this.isGrounded = false;
    }

    // Apply gravity
    if (!this.isGrounded) {
      this.vy += this.gravity * dt;
    }

    // Integrate position
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Clamp to world bounds
    const halfW = this.width / 2;
    this.x = Math.max(halfW, Math.min(this.worldWidth - halfW, this.x));

    // Ground collision
    if (this.y >= this.groundY) {
      this.y = this.groundY;
      this.vy = 0;
      this.isGrounded = true;
    }

    // Determine animation state
    if (this.interactTimer > 0) {
      this.state = PlayerState.INTERACTING;
    } else if (!this.isGrounded) {
      this.state = this.vy < 0 ? PlayerState.JUMPING : PlayerState.FALLING;
    } else if (Math.abs(this.vx) > 0) {
      this.state = isRunning ? PlayerState.RUNNING : PlayerState.WALKING;
    } else {
      this.state = PlayerState.IDLE;
    }
  }

  /**
   * Render the articulated 2D side-view character.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.facing, 1);

    // Compute procedural animation poses
    let bodyBob = 0;
    let lean = 0;
    let legSwing = 0;
    let armSwing = 0;
    let interactArmAngle = 0;

    switch (this.state) {
      case PlayerState.IDLE:
        bodyBob = Math.sin(this.animTime * 2.5) * 2;
        armSwing = Math.sin(this.animTime * 2.5) * 0.08;
        break;
      case PlayerState.WALKING:
        bodyBob = Math.abs(Math.sin(this.animTime * 8)) * -3;
        legSwing = Math.sin(this.animTime * 8) * 0.55;
        armSwing = -legSwing * 0.7;
        lean = 0.06;
        break;
      case PlayerState.RUNNING:
        bodyBob = Math.abs(Math.sin(this.animTime * 13)) * -5;
        legSwing = Math.sin(this.animTime * 13) * 0.85;
        armSwing = -legSwing * 0.85;
        lean = 0.18;
        break;
      case PlayerState.JUMPING:
        legSwing = 0.45;
        armSwing = -0.65;
        lean = -0.05;
        break;
      case PlayerState.FALLING:
        legSwing = -0.25;
        armSwing = -1.1;
        lean = 0.08;
        break;
      case PlayerState.INTERACTING: {
        const progress = 1 - this.interactTimer / this.interactDuration;
        interactArmAngle = -Math.sin(progress * Math.PI) * 1.25;
        lean = 0.1;
        break;
      }
    }

    // Subtle ground shadow
    if (this.isGrounded) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.ellipse(0, 2, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(0, bodyBob);
    ctx.rotate(lean);

    // Back leg
    this.drawLimb(ctx, -3, -24, 6, 22, -legSwing, "#0f2942");

    // Back arm
    this.drawLimb(ctx, -2, -46, 5, 19, -armSwing, "#123454");

    // Torso (diving suit)
    ctx.fillStyle = "#1b4965";
    ctx.beginPath();
    ctx.roundRect(-10, -50, 20, 28, 6);
    ctx.fill();

    // Bioluminescent suit stripe
    ctx.fillStyle = "#00f5d4";
    ctx.fillRect(-2, -46, 4, 18);

    // Front leg
    this.drawLimb(ctx, 3, -24, 6, 22, legSwing, "#163b5c");

    // Head / Helmet
    ctx.fillStyle = "#1b4965";
    ctx.beginPath();
    ctx.arc(0, -58, 12, 0, Math.PI * 2);
    ctx.fill();

    // Glowing visor
    ctx.save();
    ctx.shadowColor = "#00f5d4";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.roundRect(2, -63, 11, 8, 4);
    ctx.fill();
    ctx.restore();

    // Front arm (reaches forward during interaction)
    const frontArmAngle = this.state === PlayerState.INTERACTING ? interactArmAngle : armSwing;
    this.drawLimb(ctx, 2, -46, 5, 19, frontArmAngle, "#1f5678");

    // Interaction bioluminescent pulse ring
    if (this.state === PlayerState.INTERACTING) {
      const progress = 1 - this.interactTimer / this.interactDuration;
      const radius = 6 + progress * 28;
      ctx.save();
      ctx.strokeStyle = `rgba(0, 245, 212, ${1 - progress})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(20, -44, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Helper to draw a rotated limb segment.
   */
  drawLimb(ctx, x, y, width, length, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-width / 2, 0, width, length, width / 2);
    ctx.fill();
    ctx.restore();
  }
}
