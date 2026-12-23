/**
 * Game Foundation - 2D Side-View HTML5 Canvas
 * Handles responsive canvas sizing, game loop, FPS tracking, and initial game state.
 */

import { ReefEnvironment } from "./environment.js";
import { Player } from "./player.js";
import { CapstanSystem } from "./capstan.js";
import { BargeSystem } from "./barge.js";
import { OceanCurrentSystem } from "./current.js";
import { InteractableSystem } from "./interactables.js";
import { TutorialSystem } from "./tutorial.js";
import { CrumblingTileSystem } from "./crumblingTiles.js";
import { TideBarrierSystem } from "./tideBarriers.js";
import { GameHud } from "./hud.js";
import { EffectsSystem } from "./effects.js";

const LOGICAL_WIDTH = 1280;
const LOGICAL_HEIGHT = 720;
const TARGET_FPS = 60;
const MAX_DELTA_TIME = 0.05; // Clamp dt to 50ms to prevent physics spikes on tab switch

const GameState = Object.freeze({
  MENU: "menu",
  PLAYING: "playing",
  PAUSED: "paused",
});

class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");

    this.state = GameState.MENU;
    this.lastTimestamp = 0;
    this.rafId = null;

    // Level 1 objective & victory state
    this.level = 1;
    this.levelComplete = false;
    this.levelFailed = false;
    this.victoryTimer = 0;
    this.victoryParticles = [];
    this.continueButtonRect = {
      x: LOGICAL_WIDTH / 2 - 90,
      y: LOGICAL_HEIGHT / 2 + 52,
      width: 180,
      height: 44,
    };

    // FPS tracking
    this.fps = 0;
    this.frameCount = 0;
    this.fpsTimer = 0;

    // Side-view world constants
    this.groundY = LOGICAL_HEIGHT - 120;
    this.environment = new ReefEnvironment(LOGICAL_WIDTH, LOGICAL_HEIGHT, this.groundY);
    this.capstan = new CapstanSystem(this.groundY);
    this.barges = new BargeSystem(LOGICAL_WIDTH);
    this.oceanCurrent = new OceanCurrentSystem();
    this.interactables = new InteractableSystem(this.groundY);
    this.tutorial = new TutorialSystem();
    this.crumblingTiles = new CrumblingTileSystem(this.groundY);
    this.tideBarriers = new TideBarrierSystem(this.groundY);
    this.hud = new GameHud();
    this.effects = new EffectsSystem();
    this.player = new Player(LOGICAL_WIDTH * 0.25, this.groundY, LOGICAL_WIDTH);
    this.keys = new Set();

    // Bind methods
    this.handleResize = this.handleResize.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.loop = this.loop.bind(this);
  }

  /**
   * Initialize listeners, sizing, and start the game loop.
   */
  init() {
    this.handleResize();
    window.addEventListener("resize", this.handleResize);
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);

    this.canvas.addEventListener("mousedown", (e) => {
      this.effects.unlockAudio();
      const pos = this.getLogicalMousePos(e);
      if (this.levelComplete && this.isPointInRect(pos, this.continueButtonRect)) {
        this.handleContinue();
        return;
      }
      this.capstan.onMouseDown(pos.x, pos.y);
    });
    window.addEventListener("mousemove", (e) => {
      const pos = this.getLogicalMousePos(e);
      this.capstan.onMouseMove(pos.x, pos.y);
    });
    window.addEventListener("mouseup", () => {
      this.capstan.onMouseUp();
    });
    this.canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.capstan.adjustTension(e.deltaY < 0 ? 0.06 : -0.06);
      },
      { passive: false }
    );

    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  /**
   * Resize the canvas to fit the viewport while preserving 16:9 aspect ratio
   * and scaling for high-DPI displays.
   */
  handleResize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const targetAspect = LOGICAL_WIDTH / LOGICAL_HEIGHT;
    const viewportAspect = viewportWidth / viewportHeight;

    let displayWidth;
    let displayHeight;

    if (viewportAspect > targetAspect) {
      displayHeight = viewportHeight;
      displayWidth = displayHeight * targetAspect;
    } else {
      displayWidth = viewportWidth;
      displayHeight = displayWidth / targetAspect;
    }

    this.canvas.style.width = `${Math.floor(displayWidth)}px`;
    this.canvas.style.height = `${Math.floor(displayHeight)}px`;

    this.canvas.width = Math.floor(LOGICAL_WIDTH * dpr);
    this.canvas.height = Math.floor(LOGICAL_HEIGHT * dpr);

    // Normalize drawing coordinates to LOGICAL_WIDTH x LOGICAL_HEIGHT
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /**
   * Handle basic state transitions via keyboard.
   * @param {KeyboardEvent} event
   */
  handleKeyDown(event) {
    this.effects.unlockAudio();
    this.keys.add(event.code);

    if (event.code === "Space" || event.code === "Enter") {
      if (this.levelFailed) {
        this.retryLevel();
        return;
      }
      if (this.levelComplete) {
        this.handleContinue();
        return;
      }
      if (this.state === GameState.MENU) {
        this.state = GameState.PLAYING;
      }
    } else if (event.code === "KeyP" || event.code === "Escape") {
      if (this.state === GameState.PLAYING) {
        this.state = GameState.PAUSED;
      } else if (this.state === GameState.PAUSED) {
        this.state = GameState.PLAYING;
      }
    } else if (event.code === "KeyC" && this.state === GameState.PLAYING) {
      if (this.capstan.nearbyNode) {
        this.capstan.toggleConnection();
      }
    }
  }

  /**
   * Convert client mouse coordinates to logical 1280x720 canvas coordinates.
   * @param {MouseEvent} event
   */
  getLogicalMousePos(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * LOGICAL_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT,
    };
  }

  /**
   * Release key state.
   * @param {KeyboardEvent} event
   */
  handleKeyUp(event) {
    this.keys.delete(event.code);
  }

  /**
   * Main requestAnimationFrame loop.
   * @param {number} timestamp
   */
  loop(timestamp) {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), MAX_DELTA_TIME);

    this.updateFps(rawDt);

    if (this.state === GameState.PLAYING) {
      this.update(dt);
    } else {
      // Keep ambient underwater currents and bubbles gently moving on menu
      this.environment.update(dt * 0.6);
    }

    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  }

  /**
   * Update FPS counter once per second.
   * @param {number} rawDt
   */
  updateFps(rawDt) {
    this.frameCount += 1;
    this.fpsTimer += rawDt;

    if (this.fpsTimer >= 1) {
      this.fps = Math.round(this.frameCount / this.fpsTimer);
      this.frameCount = 0;
      this.fpsTimer = 0;
    }
  }

  /**
   * Update game logic.
   * @param {number} dt - Delta time in seconds
   */
  update(dt) {
    this.environment.update(dt);
    this.oceanCurrent.update(dt);
    const prevBounce = this.capstan.pawlBounce;
    this.capstan.update(dt, this.player, this.keys);
    if (this.capstan.pawlBounce > 0.85 && prevBounce <= 0.85) {
      this.effects.playRatchetClick();
    }
    this.interactables.update(dt, this.player, this.keys, this.capstan);
    this.barges.update(dt, this.capstan, this.oceanCurrent);
    this.crumblingTiles.update(dt, this.player);
    if (!this.levelFailed && this.tideBarriers.update(dt, this.player)) {
      this.levelFailed = true;
      this.effects.playFailure();
      this.effects.triggerShake(10, 0.35);
    }
    this.effects.update(dt);
    const platforms = [
      ...this.environment.getPlatformColliders(),
      ...this.crumblingTiles.getColliders(),
    ];
    this.player.update(dt, this.keys, platforms);
    this.tutorial.update({
      player: this.player,
      capstan: this.capstan,
      barges: this.barges,
      keys: this.keys,
    });

    // Objective check: detect when all active barges reach the East Dock
    const allBargesDocked =
      this.barges.barges.length > 0 &&
      this.barges.barges.every((b) => b.x >= this.tutorial.destinationX - 40);
    if (!this.levelComplete && allBargesDocked) {
      const leadBarge = this.barges.barges[0];
      this.levelComplete = true;
      this.victoryTimer = 0;
      this.effects.playVictory();
      this.spawnVictoryParticles(leadBarge.x, leadBarge.baseY);
    }

    if (this.levelComplete) {
      this.victoryTimer += dt;
      this.updateVictoryParticles(dt);
    }
  }

  spawnVictoryParticles(originX, originY) {
    const colors = ["#00f5d4", "#38bdf8", "#ffbe0b", "#f472b6"];
    this.victoryParticles = [];
    for (let i = 0; i < 40; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 180;
      this.victoryParticles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        radius: 2.5 + Math.random() * 3.5,
        color: colors[i % colors.length],
        life: 1,
      });
    }
  }

  updateVictoryParticles(dt) {
    for (const p of this.victoryParticles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      p.life = Math.max(0, p.life - dt * 0.45);
    }
  }

  isPointInRect(pos, rect) {
    return (
      pos.x >= rect.x &&
      pos.x <= rect.x + rect.width &&
      pos.y >= rect.y &&
      pos.y <= rect.y + rect.height
    );
  }

  handleContinue() {
    this.level = 2;
    this.levelComplete = false;
    this.levelFailed = false;
    this.victoryParticles = [];
    this.capstan.setLevel(2);
    this.barges.setLevel(2);
    this.oceanCurrent.setLevel(2);
    this.crumblingTiles.setActive(true);
    this.tideBarriers.setActive(true);
    this.tutorial.currentStep = 0;
    this.tutorial.completed = true;
  }

  retryLevel() {
    this.levelFailed = false;
    this.player.x = LOGICAL_WIDTH * 0.25;
    this.player.y = this.groundY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.crumblingTiles.setActive(this.level >= 2);
    this.tideBarriers.setActive(this.level >= 2);
  }

  /**
   * Render the 2D side-view scene and UI overlays.
   */
  render() {
    const ctx = this.ctx;
    ctx.save();
    this.effects.applyShake(ctx);

    // 1. Bioluminescent underwater reef shelf environment
    this.environment.render(ctx);

    // 2. Heavy cargo barges
    this.barges.render(ctx);

    // 3. Atoll-current capstan mechanism, crumbling tiles, tide barriers & interactive objects
    this.crumblingTiles.render(ctx);
    this.tideBarriers.render(ctx);
    this.capstan.render(ctx);
    this.interactables.render(ctx);

    // 4. Player character
    this.player.render(ctx);

    // 5. HUD (FPS, State, Ocean Current, and Tutorial / Level 2 Objective)
    this.hud.render(ctx, {
      level: this.level,
      state: this.state,
      fps: this.fps,
      targetFps: TARGET_FPS,
      player: this.player,
      capstan: this.capstan,
      barges: this.barges,
      destinationX: this.tutorial.destinationX,
      crumblingTiles: this.crumblingTiles,
      tideBarriers: this.tideBarriers,
      canvasWidth: LOGICAL_WIDTH,
      canvasHeight: LOGICAL_HEIGHT,
    });
    this.oceanCurrent.render(ctx, LOGICAL_WIDTH);
    if (this.level === 1) {
      this.tutorial.render(ctx, LOGICAL_WIDTH);
    } else {
      this.renderLevel2Objective(ctx);
    }

    // 6. State & Victory overlays
    if (this.levelFailed) {
      this.renderOverlay(ctx, "TIDE BARRIER HIT!", "Press SPACE or ENTER to Retry Level");
    } else if (this.levelComplete) {
      this.renderVictoryOverlay(ctx);
    } else if (this.state === GameState.MENU) {
      this.renderOverlay(ctx, "2D SIDE-VIEW GAME", "Press SPACE or ENTER to Start");
    } else if (this.state === GameState.PAUSED) {
      this.renderOverlay(ctx, "PAUSED", "Press P or ESC to Resume");
    }

    ctx.restore();
  }

  renderLevel2Objective(ctx) {
    const dockedCount = this.barges.barges.filter(
      (b) => b.x >= this.tutorial.destinationX - 40
    ).length;
    const total = this.barges.barges.length;
    const boxW = 540;
    const boxH = 54;
    const x = (LOGICAL_WIDTH - boxW) / 2;
    const y = 16;

    ctx.save();
    ctx.fillStyle = "rgba(15, 20, 30, 0.78)";
    ctx.strokeStyle = "rgba(255, 77, 158, 0.65)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, boxW, boxH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#ff4d9e";
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.fillText(`LEVEL 2 OBJECTIVE — Docked: ${dockedCount}/${total}`, LOGICAL_WIDTH / 2, y + 9);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "400 12px system-ui, sans-serif";
    ctx.fillText(
      "Manage chain tension, dodge tide barriers & crumbling tiles, and haul both barges!",
      LOGICAL_WIDTH / 2,
      y + 29
    );
    ctx.restore();
  }

  renderVictoryOverlay(ctx) {
    // Celebratory bioluminescent particles
    ctx.save();
    for (const p of this.victoryParticles) {
      if (p.life <= 0) continue;
      ctx.globalAlpha = p.life;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Victory modal
    ctx.save();
    ctx.fillStyle = "rgba(11, 14, 20, 0.72)";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const pulse = 1 + Math.sin(this.victoryTimer * 4) * 0.03;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = "#00f5d4";
    ctx.font = `700 ${Math.round(44 * pulse)}px system-ui, sans-serif`;
    ctx.fillText("LEVEL 1 COMPLETE!", LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 44);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "400 18px system-ui, sans-serif";
    ctx.fillText(
      "ORE-01 safely docked at the East Reef.",
      LOGICAL_WIDTH / 2,
      LOGICAL_HEIGHT / 2 + 4
    );

    // Continue button
    const btn = this.continueButtonRect;
    ctx.fillStyle = "#00f5d4";
    ctx.beginPath();
    ctx.roundRect(btn.x, btn.y, btn.width, btn.height, 8);
    ctx.fill();

    ctx.fillStyle = "#0b0e14";
    ctx.font = "700 16px system-ui, sans-serif";
    ctx.fillText("Continue", btn.x + btn.width / 2, btn.y + btn.height / 2);
    ctx.restore();
  }

  /**
   * Render debug/status HUD.
   * @param {CanvasRenderingContext2D} ctx
   */
  renderHud(ctx) {
    ctx.save();
    ctx.fillStyle = "rgba(15, 20, 30, 0.65)";
    ctx.fillRect(16, 16, 170, 56);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 14px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(`FPS: ${this.fps} / ${TARGET_FPS}`, 28, 26);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 13px system-ui, sans-serif";
    ctx.fillText(`Level ${this.level} | ${this.state.toUpperCase()}`, 28, 46);
    ctx.restore();
  }

  /**
   * Render centered state overlay.
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} title
   * @param {string} subtitle
   */
  renderOverlay(ctx, title, subtitle) {
    ctx.save();
    ctx.fillStyle = "rgba(11, 14, 20, 0.6)";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 48px system-ui, sans-serif";
    ctx.fillText(title, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 24);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "400 20px system-ui, sans-serif";
    ctx.fillText(subtitle, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 28);
    ctx.restore();
  }
}

const canvas = document.getElementById("game-canvas");
if (canvas instanceof HTMLCanvasElement) {
  const game = new Game(canvas);
  game.init();
}
