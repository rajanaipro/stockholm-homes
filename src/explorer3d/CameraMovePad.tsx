import { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import type { MoveAction } from './freeMoveController';

export interface CameraMovePadProps {
  onZoom: (delta: 1 | -1) => void;
  onActionChange: (action: MoveAction, active: boolean) => void;
  onActionNudge: (action: MoveAction) => void;
  labels: {
    zoomIn: string;
    zoomOut: string;
    moveForward: string;
    moveBack: string;
    moveLeft: string;
    moveRight: string;
    turnLeft: string;
    turnRight: string;
    moveHint: string;
  };
}

export function CameraMovePad({
  onZoom,
  onActionChange,
  onActionNudge,
  labels,
}: CameraMovePadProps) {
  const [pressed, setPressed] = useState<MoveAction | null>(null);
  const pointerDownAtRef = useRef<number>(0);

  const renderMoveBtn = (
    action: MoveAction,
    label: string,
    Icon: React.ComponentType<{ className?: string }>
  ) => {
    const isPressed = pressed === action;
    return (
      <button
        type="button"
        aria-label={label}
        title={label}
        onPointerDown={(e) => {
          e.preventDefault();
          pointerDownAtRef.current = performance.now();
          setPressed(action);
          onActionChange(action, true);
        }}
        onPointerUp={() => {
          setPressed((p) => (p === action ? null : p));
          onActionChange(action, false);
        }}
        onPointerLeave={() => {
          if (pressed === action) {
            setPressed(null);
            onActionChange(action, false);
          }
        }}
        onPointerCancel={() => {
          setPressed((p) => (p === action ? null : p));
          onActionChange(action, false);
        }}
        onClick={(e) => {
          const heldMs = performance.now() - pointerDownAtRef.current;
          // Quick clicks (<180ms) or keyboard Enter/Space trigger a smooth nudge step
          if (e.detail === 0 || heldMs < 180) {
            onActionNudge(action);
          }
        }}
        className="w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer select-none transition-colors hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        style={{
          backgroundColor: isPressed ? 'var(--accent)' : 'var(--bg-muted)',
          borderColor: isPressed ? 'var(--accent)' : 'var(--border-subtle)',
          color: isPressed ? '#ffffff' : 'var(--text-primary)',
        }}
      >
        <Icon className="w-4 h-4" />
      </button>
    );
  };

  return (
    <div className="absolute top-16 right-3 z-20 flex flex-col items-end gap-2">
      {/* Zoom In / Out */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onZoom(1)}
          aria-label={labels.zoomIn}
          title={labels.zoomIn}
          className="w-9 h-9 rounded-xl border shadow-md backdrop-blur-md flex items-center justify-center cursor-pointer transition-colors hover:border-[var(--accent)]"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onZoom(-1)}
          aria-label={labels.zoomOut}
          title={labels.zoomOut}
          className="w-9 h-9 rounded-xl border shadow-md backdrop-blur-md flex items-center justify-center cursor-pointer transition-colors hover:border-[var(--accent)]"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <Minus className="w-4 h-4" />
        </button>
      </div>

      {/* Game-Style Directional Pad */}
      <div
        className="rounded-xl border p-2 shadow-lg backdrop-blur-md space-y-1.5"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-surface) 90%, transparent)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="grid grid-cols-3 gap-1">
          {renderMoveBtn('turnLeft', labels.turnLeft, RotateCcw)}
          {renderMoveBtn('forward', labels.moveForward, ChevronUp)}
          {renderMoveBtn('turnRight', labels.turnRight, RotateCw)}
          {renderMoveBtn('left', labels.moveLeft, ChevronLeft)}
          {renderMoveBtn('back', labels.moveBack, ChevronDown)}
          {renderMoveBtn('right', labels.moveRight, ChevronRight)}
        </div>
        <div
          className="text-[9.5px] font-medium text-center tracking-tight select-none"
          style={{ color: 'var(--text-muted)' }}
        >
          {labels.moveHint}
        </div>
      </div>
    </div>
  );
}
