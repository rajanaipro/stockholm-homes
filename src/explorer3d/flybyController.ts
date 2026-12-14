import type { Map as MapLibreMap } from 'maplibre-gl';
import type { Suburb3DStop } from './flybyTypes';

export type FlybyMode = 'playing' | 'paused' | 'finished' | 'free';
export type FlybySpeed = 0.5 | 1 | 1.5 | 2;

export interface FlybyControllerCallbacks {
  onStopChange: (index: number) => void;
  onModeChange: (mode: FlybyMode) => void;
}

interface CameraPose {
  lng: number;
  lat: number;
  zoom: number;
  pitch: number;
  bearing: number;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpAngleDeg(from: number, to: number, t: number): number {
  const diff = ((((to - from) % 360) + 540) % 360) - 180;
  return from + diff * t;
}

export class FlybyController {
  private map: MapLibreMap;
  private stops: Suburb3DStop[];
  private callbacks: FlybyControllerCallbacks;

  private currentIndex = 0;
  private mode: FlybyMode = 'paused';
  private speedMultiplier: FlybySpeed = 1;
  private zoomOffset = 0;

  private rafId: number | null = null;
  private lastTickMs = 0;
  private phaseElapsedMs = 0;
  private fromPose: CameraPose | null = null;
  private finished = false;
  private destroyed = false;

  private handleUserInterrupt = (e: { originalEvent?: unknown }) => {
    if (!e.originalEvent) return;
    if (this.mode === 'playing') {
      this.stopForFreeExplore();
    }
  };

  constructor(
    map: MapLibreMap,
    stops: Suburb3DStop[],
    callbacks: FlybyControllerCallbacks
  ) {
    this.map = map;
    this.stops = stops;
    this.callbacks = callbacks;

    this.map.on('dragstart', this.handleUserInterrupt);
    this.map.on('wheel', this.handleUserInterrupt);
    this.map.on('touchstart', this.handleUserInterrupt);
  }

  private captureCurrentPose(): CameraPose {
    const c = this.map.getCenter();
    return {
      lng: c.lng,
      lat: c.lat,
      zoom: this.map.getZoom(),
      pitch: this.map.getPitch(),
      bearing: this.map.getBearing(),
    };
  }

  private stopRaf() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public getMode(): FlybyMode {
    return this.mode;
  }

  public getSpeed(): FlybySpeed {
    return this.speedMultiplier;
  }

  public setSpeed(multiplier: FlybySpeed) {
    this.speedMultiplier = multiplier;
  }

  public adjustZoomOffset(delta: number) {
    if (this.mode === 'playing') {
      this.zoomOffset = Math.max(-2.5, Math.min(2.0, this.zoomOffset + delta));
    } else {
      const nextZoom = Math.max(12, Math.min(19.5, this.map.getZoom() + delta));
      this.map.easeTo({ zoom: nextZoom, duration: 320 });
    }
  }

  public setStops(nextStops: Suburb3DStop[]) {
    if (this.destroyed || nextStops.length === 0) return;
    const prevStopId = this.stops[this.currentIndex]?.id;
    this.stops = nextStops;

    const preservedIdx = prevStopId
      ? nextStops.findIndex((s) => s.id === prevStopId)
      : -1;

    if (preservedIdx >= 0) {
      this.currentIndex = preservedIdx;
    } else {
      this.currentIndex = Math.min(this.currentIndex, nextStops.length - 1);
      this.fromPose = this.captureCurrentPose();
      this.phaseElapsedMs = 0;
    }
    this.callbacks.onStopChange(this.currentIndex);
  }

  public play() {
    if (this.destroyed || this.stops.length === 0) return;
    if (this.finished) {
      this.finished = false;
      this.currentIndex = 0;
      this.phaseElapsedMs = 0;
      this.fromPose = this.captureCurrentPose();
      this.callbacks.onStopChange(0);
    } else if (!this.fromPose) {
      this.fromPose = this.captureCurrentPose();
    }
    this.mode = 'playing';
    this.callbacks.onModeChange('playing');
    this.lastTickMs = performance.now();
    this.startLoop();
  }

  public pause() {
    this.stopRaf();
    this.map.stop();
    this.mode = 'paused';
    this.callbacks.onModeChange('paused');
  }

  public stopForFreeExplore() {
    this.stopRaf();
    this.mode = 'free';
    this.callbacks.onModeChange('free');
  }

  public replay() {
    this.stopRaf();
    this.finished = false;
    this.currentIndex = 0;
    this.phaseElapsedMs = 0;
    this.zoomOffset = 0;
    this.fromPose = this.captureCurrentPose();
    this.callbacks.onStopChange(0);
    this.play();
  }

  public goToStop(index: number, keepPlaying = false) {
    if (this.destroyed || this.stops.length === 0) return;
    this.stopRaf();
    this.finished = false;
    const clamped = ((index % this.stops.length) + this.stops.length) % this.stops.length;
    this.currentIndex = clamped;
    this.phaseElapsedMs = 0;
    this.fromPose = this.captureCurrentPose();
    this.callbacks.onStopChange(clamped);

    const stop = this.stops[clamped];
    if (keepPlaying) {
      this.play();
    } else {
      this.mode = 'paused';
      this.callbacks.onModeChange('paused');
      this.map.flyTo({
        center: stop.center,
        zoom: Math.max(12, Math.min(19.5, stop.zoom + this.zoomOffset)),
        pitch: stop.pitch,
        bearing: stop.bearing,
        duration: 1400,
        essential: true,
      });
    }
  }

  private startLoop() {
    this.stopRaf();
    const tick = (nowMs: number) => {
      if (this.destroyed || this.mode !== 'playing' || this.stops.length === 0) return;

      const rawDt = Math.min(64, Math.max(0, nowMs - this.lastTickMs));
      this.lastTickMs = nowMs;
      this.phaseElapsedMs += rawDt * this.speedMultiplier;

      const stop = this.stops[this.currentIndex];
      const totalMs = Math.max(4000, stop.durationMs);

      if (this.phaseElapsedMs >= totalMs) {
        if (this.currentIndex >= this.stops.length - 1) {
          this.map.jumpTo({
            center: stop.center,
            zoom: Math.max(12, Math.min(19.5, stop.zoom + this.zoomOffset)),
            pitch: stop.pitch,
            bearing: stop.bearing + stop.orbitDeltaBearing,
          });
          this.finished = true;
          this.mode = 'finished';
          this.stopRaf();
          this.callbacks.onModeChange('finished');
          return;
        }
        this.fromPose = {
          lng: stop.center[0],
          lat: stop.center[1],
          zoom: Math.max(12, Math.min(19.5, stop.zoom + this.zoomOffset)),
          pitch: stop.pitch,
          bearing: stop.bearing + stop.orbitDeltaBearing,
        };
        this.phaseElapsedMs = this.phaseElapsedMs - totalMs;
        this.currentIndex += 1;
        this.callbacks.onStopChange(this.currentIndex);
      }

      const activeStop = this.stops[this.currentIndex];
      const activeTotalMs = Math.max(4000, activeStop.durationMs);
      const activeGlideMs = activeTotalMs * 0.52;
      const targetZoom = Math.max(12, Math.min(19.5, activeStop.zoom + this.zoomOffset));
      const from = this.fromPose ?? this.captureCurrentPose();

      if (this.phaseElapsedMs <= activeGlideMs) {
        const t = easeInOutCubic(Math.min(1, this.phaseElapsedMs / activeGlideMs));
        this.map.jumpTo({
          center: [
            lerp(from.lng, activeStop.center[0], t),
            lerp(from.lat, activeStop.center[1], t),
          ],
          zoom: lerp(from.zoom, targetZoom, t),
          pitch: lerp(from.pitch, activeStop.pitch, t),
          bearing: lerpAngleDeg(from.bearing, activeStop.bearing, t),
        });
      } else {
        const orbitElapsed = this.phaseElapsedMs - activeGlideMs;
        const orbitDur = Math.max(1, activeTotalMs - activeGlideMs);
        const tOrbit = Math.min(1, orbitElapsed / orbitDur);
        this.map.jumpTo({
          center: activeStop.center,
          zoom: targetZoom,
          pitch: activeStop.pitch,
          bearing: activeStop.bearing + activeStop.orbitDeltaBearing * tOrbit,
        });
      }

      this.rafId = window.requestAnimationFrame(tick);
    };

    this.rafId = window.requestAnimationFrame(tick);
  }

  public destroy() {
    this.destroyed = true;
    this.stopRaf();
    this.map.off('dragstart', this.handleUserInterrupt);
    this.map.off('wheel', this.handleUserInterrupt);
    this.map.off('touchstart', this.handleUserInterrupt);
  }
}
