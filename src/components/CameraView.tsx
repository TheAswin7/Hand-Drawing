/**
 * CameraView.tsx
 * ──────────────
 * Full-screen video + canvas overlay component.
 * The canvas sits exactly on top of the mirrored video feed,
 * and a floating cursor dot shows the tracked finger position.
 */

import React, { useEffect, useRef } from "react";

interface CameraViewProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  cursorPos: { x: number; y: number } | null;
  isDrawing: boolean;
  isPinching: boolean;
  brushColor: string;
  brushThickness: number;
}

export const CameraView: React.FC<CameraViewProps> = ({
  videoRef,
  canvasRef,
  cursorPos,
  isDrawing,
  isPinching,
  brushColor,
  brushThickness,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // ─── Keep canvas size matched to container ───
  useEffect(() => {
    function resize() {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;

      const rect = container.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    }

    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [canvasRef]);

  // Compute cursor visual properties
  const cursorSize = isDrawing
    ? brushThickness * 2.5
    : isPinching
    ? 24
    : 16;

  const cursorOpacity = cursorPos ? (isDrawing ? 1 : 0.6) : 0;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-black"
    >
      {/* ─── Video Feed (mirrored) ─── */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="absolute inset-0 w-full h-full object-cover"
        style={{ transform: "scaleX(-1)" }}
      />

      {/* ─── Subtle video overlay for better contrast ─── */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/30 pointer-events-none" />

      {/* ─── Drawing Canvas ─── */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{ zIndex: 10 }}
      />

      {/* ─── Floating Cursor ─── */}
      {cursorPos && (
        <div
          className="cursor-dot z-20"
          style={{
            left: cursorPos.x,
            top: cursorPos.y,
            width: cursorSize,
            height: cursorSize,
            opacity: cursorOpacity,
            border: `2px solid ${isDrawing ? brushColor : isPinching ? "#a855f7" : "rgba(255,255,255,0.5)"}`,
            backgroundColor: isDrawing
              ? `${brushColor}30`
              : "transparent",
            boxShadow: isDrawing
              ? `0 0 ${brushThickness * 3}px ${brushColor}60, 0 0 ${brushThickness}px ${brushColor}`
              : isPinching
              ? "0 0 12px rgba(168, 85, 247, 0.4)"
              : "0 0 8px rgba(255,255,255,0.1)",
          }}
        />
      )}

      {/* ─── Corner Vignette ─── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 50%, rgba(5,5,16,0.6) 100%)",
          zIndex: 15,
        }}
      />

      {/* ─── Watermark ─── */}
      <div className="absolute bottom-4 right-4 z-20 opacity-20 pointer-events-none">
        <p className="text-[10px] font-mono text-white tracking-widest">
          AIRCANVAS v1.0
        </p>
      </div>
    </div>
  );
};
