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
      const pos = this.getLogicalMousePos(e);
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
    this.keys.add(event.code);

    if (event.code === "Space" || event.code === "Enter") {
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
    this.capstan.update(dt, this.player, this.keys);
    this.interactables.update(dt, this.player, this.keys, this.capstan);
    this.barges.update(dt, this.capstan, this.oceanCurrent);
    this.player.update(dt, this.keys, this.environment.getPlatformColliders());
    this.tutorial.update({
      player: this.player,
      capstan: this.capstan,
      barges: this.barges,
      keys: this.keys,
    });
  }

  /**
   * Render the 2D side-view scene and UI overlays.
   */
  render() {
    const ctx = this.ctx;

    // 1. Bioluminescent underwater reef shelf environment
    this.environment.render(ctx);

    // 2. Heavy cargo barges
    this.barges.render(ctx);

    // 3. Atoll-current capstan mechanism & interactive objects
    this.capstan.render(ctx);
    this.interactables.render(ctx);

    // 4. Player character
    this.player.render(ctx);

    // 5. HUD (FPS, State, Ocean Current, and Tutorial)
    this.renderHud(ctx);
    this.oceanCurrent.render(ctx, LOGICAL_WIDTH);
    this.tutorial.render(ctx, LOGICAL_WIDTH);

    // 3. State overlays
    if (this.state === GameState.MENU) {
      this.renderOverlay(ctx, "2D SIDE-VIEW GAME", "Press SPACE or ENTER to Start");
    } else if (this.state === GameState.PAUSED) {
      this.renderOverlay(ctx, "PAUSED", "Press P or ESC to Resume");
    }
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
    ctx.fillText(`Level 1 | ${this.state.toUpperCase()}`, 28, 46);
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
