import type { Map as MapLibreMap } from 'maplibre-gl';
import { computeBearingMoveDelta, computeZoomScaledMoveSpeed } from './flybyUtils';

export type MoveAction =
  | 'forward'
  | 'back'
  | 'left'
  | 'right'
  | 'turnLeft'
  | 'turnRight';

export class FreeMoveController {
  private map: MapLibreMap;
  private onUserMoveStart: () => void;
  private active = new Set<MoveAction>();
  private rafId: number | null = null;
  private lastTickMs = 0;
  private velForward = 0;
  private velRight = 0;
  private velTurn = 0;
  private speedMultiplier = 1;
  private enabled = true;
  private destroyed = false;

  private handleKeyDown = (e: KeyboardEvent) => {
    if (!this.enabled || e.metaKey || e.ctrlKey || e.altKey) return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }

    const action = this.keyToAction(e.code);
    if (!action) return;
    if (e.code.startsWith('Arrow')) {
      e.preventDefault();
    }
    this.setInput(action, true);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    const action = this.keyToAction(e.code);
    if (!action) return;
    this.setInput(action, false);
  };

  private handleBlur = () => {
    this.clearInputs();
  };

  constructor(map: MapLibreMap, onUserMoveStart: () => void) {
    this.map = map;
    this.onUserMoveStart = onUserMoveStart;

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  private keyToAction(code: string): MoveAction | null {
    switch (code) {
      case 'KeyW':
      case 'ArrowUp':
        return 'forward';
      case 'KeyS':
      case 'ArrowDown':
        return 'back';
      case 'KeyA':
      case 'ArrowLeft':
        return 'left';
      case 'KeyD':
      case 'ArrowRight':
        return 'right';
      case 'KeyQ':
        return 'turnLeft';
      case 'KeyE':
        return 'turnRight';
      default:
        return null;
    }
  }

  public setSpeed(multiplier: number) {
    this.speedMultiplier = multiplier;
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) this.clearInputs();
  }

  public clearInputs() {
    this.active.clear();
  }

  public setInput(action: MoveAction, isDown: boolean) {
    if (this.destroyed) return;
    if (isDown) {
      if (!this.enabled) return;
      const wasEmpty = this.active.size === 0;
      this.active.add(action);
      if (wasEmpty) {
        this.map.stop();
        this.onUserMoveStart();
      }
      // Give an immediate responsive start so even short holds move visibly
      if (action === 'forward') this.velForward = Math.max(this.velForward, 0.45);
      if (action === 'back') this.velForward = Math.min(this.velForward, -0.45);
      if (action === 'right') this.velRight = Math.max(this.velRight, 0.45);
      if (action === 'left') this.velRight = Math.min(this.velRight, -0.45);
      if (action === 'turnRight') this.velTurn = Math.max(this.velTurn, 0.45);
      if (action === 'turnLeft') this.velTurn = Math.min(this.velTurn, -0.45);
      this.ensureLoop();
    } else {
      this.active.delete(action);
    }
  }

  public nudge(action: MoveAction) {
    if (this.destroyed || !this.enabled) return;
    this.map.stop();
    this.onUserMoveStart();
    if (action === 'forward') this.velForward = Math.max(this.velForward, 0.95);
    if (action === 'back') this.velForward = Math.min(this.velForward, -0.95);
    if (action === 'right') this.velRight = Math.max(this.velRight, 0.95);
    if (action === 'left') this.velRight = Math.min(this.velRight, -0.95);
    if (action === 'turnRight') this.velTurn = Math.max(this.velTurn, 0.95);
    if (action === 'turnLeft') this.velTurn = Math.min(this.velTurn, -0.95);
    this.ensureLoop();
  }

  private ensureLoop() {
    if (this.rafId !== null || this.destroyed) return;
    this.lastTickMs = performance.now();
    const tick = (nowMs: number) => {
      if (this.destroyed) return;
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastTickMs) / 1000));
      this.lastTickMs = nowMs;

      const targetForward =
        (this.active.has('forward') ? 1 : 0) - (this.active.has('back') ? 1 : 0);
      const targetRight =
        (this.active.has('right') ? 1 : 0) - (this.active.has('left') ? 1 : 0);
      const targetTurn =
        (this.active.has('turnRight') ? 1 : 0) - (this.active.has('turnLeft') ? 1 : 0);

      // Smooth exponential damping for responsive yet fluid game feel
      const blend = 1 - Math.exp(-10 * dt);
      this.velForward += (targetForward - this.velForward) * blend;
      this.velRight += (targetRight - this.velRight) * blend;
      this.velTurn += (targetTurn - this.velTurn) * blend;

      const isMoving =
        Math.abs(this.velForward) > 0.015 ||
        Math.abs(this.velRight) > 0.015 ||
        Math.abs(this.velTurn) > 0.015;

      if (isMoving) {
        const current = this.map.getCenter();
        const zoom = this.map.getZoom();
        const bearing = this.map.getBearing();
        const speedMps = computeZoomScaledMoveSpeed(zoom, this.speedMultiplier);
        const [nextLng, nextLat] = computeBearingMoveDelta(
          [current.lng, current.lat],
          bearing,
          this.velForward,
          this.velRight,
          speedMps * dt
        );
        const turnDegPerSec = 52 * Math.max(0.7, this.speedMultiplier);
        const nextBearing = bearing + this.velTurn * turnDegPerSec * dt;

        this.map.jumpTo({
          center: [nextLng, nextLat],
          bearing: nextBearing,
        });
        this.rafId = window.requestAnimationFrame(tick);
      } else {
        this.velForward = 0;
        this.velRight = 0;
        this.velTurn = 0;
        this.rafId = null;
      }
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public destroy() {
    this.destroyed = true;
    this.active.clear();
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }
}
