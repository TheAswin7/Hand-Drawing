/**
 * useDrawingCanvas.ts
 * ────────────────────
 * High-performance canvas drawing hook with:
 *   - Lerp-based cursor smoothing (dampened movement)
 *   - Neon glow line rendering
 *   - Stroke history for undo support
 *   - Optimized rendering via requestAnimationFrame
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { HandPoint } from "./useHandTracker";

/* ─── Types ─── */
export interface BrushSettings {
  color: string;
  thickness: number;
  glow: number;       // Glow radius multiplier
  opacity: number;
}

interface StrokePoint {
  x: number;
  y: number;
}

interface Stroke {
  points: StrokePoint[];
  color: string;
  thickness: number;
  glow: number;
  opacity: number;
}

export interface DrawingCanvasControls {
  /** Current smoothed cursor position in canvas coordinates */
  cursorPos: { x: number; y: number } | null;
  /** Clear the entire canvas */
  clearCanvas: () => void;
  /** Undo the last stroke */
  undo: () => void;
  /** Current number of strokes */
  strokeCount: number;
  /** Whether currently actively drawing a stroke */
  isActivelyDrawing: boolean;
}

/* ─── Interpolation factor (0–1): lower = smoother but laggier ─── */
const LERP_FACTOR = 0.35;

/** Linear interpolation */
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/* ─── Hook ─── */
export function useDrawingCanvas(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  indexTip: HandPoint | null,
  isDrawing: boolean,
  brush: BrushSettings
): DrawingCanvasControls {
  // Stroke history
  const strokesRef = useRef<Stroke[]>([]);
  const currentStrokeRef = useRef<Stroke | null>(null);
  const [strokeCount, setStrokeCount] = useState(0);

  // Smoothed cursor position
  const smoothPos = useRef<{ x: number; y: number } | null>(null);
  const targetPos = useRef<{ x: number; y: number } | null>(null);
  const cursorPosState = useRef<{ x: number; y: number } | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);

  // Drawing state tracking
  const wasDrawingRef = useRef(false);
  const rafRef = useRef<number>(0);

  // ─── Convert normalized coords to canvas coords ───
  const toCanvasCoords = useCallback(
    (point: HandPoint, canvas: HTMLCanvasElement) => {
      // Mirror x-axis for natural drawing (webcam is mirrored)
      return {
        x: (1 - point.x) * canvas.width,
        y: point.y * canvas.height,
      };
    },
    []
  );

  // ─── Render a single stroke on a context ───
  const renderStroke = useCallback(
    (ctx: CanvasRenderingContext2D, stroke: Stroke) => {
      if (stroke.points.length < 2) return;

      ctx.save();

      // Outer glow layer
      ctx.globalAlpha = stroke.opacity * 0.3;
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.thickness + stroke.glow * 8;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.shadowColor = stroke.color;
      ctx.shadowBlur = stroke.glow * 20;
      ctx.filter = `blur(${stroke.glow * 2}px)`;

      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);

      // Use quadratic curves for smoother rendering
      for (let i = 1; i < stroke.points.length - 1; i++) {
        const midX = (stroke.points[i].x + stroke.points[i + 1].x) / 2;
        const midY = (stroke.points[i].y + stroke.points[i + 1].y) / 2;
        ctx.quadraticCurveTo(stroke.points[i].x, stroke.points[i].y, midX, midY);
      }
      const last = stroke.points[stroke.points.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();

      // Core line (bright center)
      ctx.filter = "none";
      ctx.globalAlpha = stroke.opacity;
      ctx.lineWidth = stroke.thickness;
      ctx.shadowBlur = stroke.glow * 12;

      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length - 1; i++) {
        const midX = (stroke.points[i].x + stroke.points[i + 1].x) / 2;
        const midY = (stroke.points[i].y + stroke.points[i + 1].y) / 2;
        ctx.quadraticCurveTo(stroke.points[i].x, stroke.points[i].y, midX, midY);
      }
      ctx.lineTo(last.x, last.y);
      ctx.stroke();

      // Inner bright core
      ctx.globalAlpha = stroke.opacity * 0.8;
      ctx.lineWidth = Math.max(1, stroke.thickness * 0.4);
      ctx.strokeStyle = "#ffffff";
      ctx.shadowColor = stroke.color;
      ctx.shadowBlur = stroke.glow * 6;

      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length - 1; i++) {
        const midX = (stroke.points[i].x + stroke.points[i + 1].x) / 2;
        const midY = (stroke.points[i].y + stroke.points[i + 1].y) / 2;
        ctx.quadraticCurveTo(stroke.points[i].x, stroke.points[i].y, midX, midY);
      }
      ctx.lineTo(last.x, last.y);
      ctx.stroke();

      ctx.restore();
    },
    []
  );

  // ─── Full redraw of all strokes ───
  const redrawAll = useCallback(
    (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw completed strokes
      for (const stroke of strokesRef.current) {
        renderStroke(ctx, stroke);
      }

      // Draw current in-progress stroke
      if (currentStrokeRef.current) {
        renderStroke(ctx, currentStrokeRef.current);
      }
    },
    [renderStroke]
  );

  // ─── Animation loop ───
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { willReadFrequently: false });
    if (!ctx) return;

    let running = true;

    function tick() {
      if (!running || !canvas || !ctx) return;

      // Update target position from hand tracking
      if (indexTip) {
        targetPos.current = toCanvasCoords(indexTip, canvas);
      } else {
        targetPos.current = null;
      }

      // Smooth interpolation
      if (targetPos.current) {
        if (!smoothPos.current) {
          // First frame — snap to position
          smoothPos.current = { ...targetPos.current };
        } else {
          // Lerp toward target
          smoothPos.current.x = lerp(
            smoothPos.current.x,
            targetPos.current.x,
            LERP_FACTOR
          );
          smoothPos.current.y = lerp(
            smoothPos.current.y,
            targetPos.current.y,
            LERP_FACTOR
          );
        }
        cursorPosState.current = { ...smoothPos.current };
        setCursorPos({ ...smoothPos.current });
      } else {
        smoothPos.current = null;
        cursorPosState.current = null;
        setCursorPos(null);
      }

      // ─── Handle drawing state transitions ───
      if (isDrawing && smoothPos.current) {
        if (!wasDrawingRef.current) {
          // Start new stroke
          currentStrokeRef.current = {
            points: [{ ...smoothPos.current }],
            color: brush.color,
            thickness: brush.thickness,
            glow: brush.glow,
            opacity: brush.opacity,
          };
        } else if (currentStrokeRef.current) {
          // Add point to current stroke (with minimum distance threshold)
          const lastPt =
            currentStrokeRef.current.points[
              currentStrokeRef.current.points.length - 1
            ];
          const dx = smoothPos.current.x - lastPt.x;
          const dy = smoothPos.current.y - lastPt.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist > 1.5) {
            // Min distance to avoid point clustering
            currentStrokeRef.current.points.push({ ...smoothPos.current });
          }
        }
        wasDrawingRef.current = true;
      } else {
        if (wasDrawingRef.current && currentStrokeRef.current) {
          // Finish stroke — move to history
          if (currentStrokeRef.current.points.length >= 2) {
            strokesRef.current.push(currentStrokeRef.current);
            setStrokeCount(strokesRef.current.length);
          }
          currentStrokeRef.current = null;
        }
        wasDrawingRef.current = false;
      }

      // Redraw
      redrawAll(ctx, canvas);

      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      running = false;
      cancelAnimationFrame(rafRef.current);
    };
  }, [canvasRef, indexTip, isDrawing, brush, toCanvasCoords, redrawAll]);

  // ─── Controls ───
  const clearCanvas = useCallback(() => {
    strokesRef.current = [];
    currentStrokeRef.current = null;
    setStrokeCount(0);

    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [canvasRef]);

  const undo = useCallback(() => {
    if (strokesRef.current.length > 0) {
      strokesRef.current.pop();
      setStrokeCount(strokesRef.current.length);
    }
  }, []);

  return {
    cursorPos,
    clearCanvas,
    undo,
    strokeCount,
    isActivelyDrawing: isDrawing && !!cursorPos,
  };
}
