/**
 * App.tsx
 * ──────
 * Main application orchestrator for AirCanvas.
 * Connects the hand tracking AI, drawing canvas, and UI controls.
 *
 * Architecture:
 *   videoRef  → useHandTracker → finger position + gesture state
 *   canvasRef → useDrawingCanvas → interpolated drawing + neon rendering
 *   Sidebar   → brush settings (color, size, glow, opacity)
 *   CameraView → video/canvas overlay with floating cursor
 */

import React, { useCallback, useRef, useState } from "react";
import { useHandTracker } from "./hooks/useHandTracker";
import { useDrawingCanvas, type BrushSettings } from "./hooks/useDrawingCanvas";
import { Sidebar } from "./components/Sidebar";
import { CameraView } from "./components/CameraView";
import { StatusIndicator } from "./components/StatusIndicator";

/* ─── Default brush configuration ─── */
const DEFAULT_BRUSH: BrushSettings = {
  color: "#00f5ff",
  thickness: 4,
  glow: 2.5,
  opacity: 0.9,
};

export default function App() {
  // ─── Refs ───
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // ─── State ───
  const [brush, setBrush] = useState<BrushSettings>(DEFAULT_BRUSH);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // ─── Hand Tracking ───
  const {
    isReady,
    isTracking,
    indexTip,
    isDrawing: gestureDrawing,
    isPinching,
    error,
  } = useHandTracker(videoRef);

  // ─── Drawing Canvas ───
  const { cursorPos, clearCanvas, undo, strokeCount } = useDrawingCanvas(
    canvasRef,
    indexTip,
    gestureDrawing,
    brush
  );

  // ─── Brush update handler ───
  const handleBrushChange = useCallback((partial: Partial<BrushSettings>) => {
    setBrush((prev) => ({ ...prev, ...partial }));
  }, []);

  return (
    <div className="w-full h-screen relative overflow-hidden bg-[#050510]">
      {/* ─── Camera + Canvas (full screen) ─── */}
      <CameraView
        videoRef={videoRef}
        canvasRef={canvasRef}
        cursorPos={cursorPos}
        isDrawing={gestureDrawing}
        isPinching={isPinching}
        brushColor={brush.color}
        brushThickness={brush.thickness}
      />

      {/* ─── Sidebar Controls ─── */}
      <Sidebar
        brush={brush}
        onBrushChange={handleBrushChange}
        onClear={clearCanvas}
        onUndo={undo}
        strokeCount={strokeCount}
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((p) => !p)}
      />

      {/* ─── Status Indicator ─── */}
      <StatusIndicator
        isReady={isReady}
        isTracking={isTracking}
        isDrawing={gestureDrawing}
        isPinching={isPinching}
        error={error}
      />

      {/* ─── Keyboard Shortcuts Handler ─── */}
      <KeyboardShortcuts
        onUndo={undo}
        onClear={clearCanvas}
        onToggleSidebar={() => setSidebarCollapsed((p) => !p)}
      />

      {/* ─── Welcome Overlay (shown before camera is ready) ─── */}
      {!isReady && !error && <LoadingOverlay />}
    </div>
  );
}

/* ─── Keyboard Shortcuts Component ─── */
function KeyboardShortcuts({
  onUndo,
  onClear,
  onToggleSidebar,
}: {
  onUndo: () => void;
  onClear: () => void;
  onToggleSidebar: () => void;
}) {
  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Ctrl/Cmd + Z → Undo
      if ((e.ctrlKey || e.metaKey) && e.key === "z") {
        e.preventDefault();
        onUndo();
      }
      // Ctrl/Cmd + Shift + X → Clear
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "X") {
        e.preventDefault();
        onClear();
      }
      // Tab → Toggle sidebar
      if (e.key === "Tab") {
        e.preventDefault();
        onToggleSidebar();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onUndo, onClear, onToggleSidebar]);

  return null;
}

/* ─── Loading Overlay ─── */
function LoadingOverlay() {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#050510]/90 backdrop-blur-sm">
      <div className="text-center animate-fade-in">
        {/* Animated logo */}
        <div className="relative mb-8 inline-flex items-center justify-center">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 
                          border border-cyan-500/20 flex items-center justify-center animate-breathe">
            <svg className="w-10 h-10 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4 2.245 4.5 4.5 0 008.4-2.245c0-.399-.078-.78-.22-1.128zm0 0a15.998 15.998 0 003.388-1.62m-5.043-.025a15.994 15.994 0 011.622-3.395m3.42 3.42a15.995 15.995 0 004.764-4.648l3.876-5.814a1.151 1.151 0 00-1.597-1.597L14.146 6.32a15.996 15.996 0 00-4.649 4.763m3.42 3.42a6.776 6.776 0 00-3.42-3.42" />
            </svg>
          </div>
        </div>

        {/* Title */}
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          <span className="text-cyan-400">Air</span>
          <span className="text-white">Canvas</span>
        </h1>
        <p className="text-sm text-white/40 mb-8">
          AI-Powered Hand Drawing Experience
        </p>

        {/* Loading spinner */}
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="relative">
            <div className="w-5 h-5 border-2 border-cyan-500/30 border-t-cyan-400 rounded-full animate-spin" />
          </div>
          <span className="text-sm text-white/50">
            Loading AI model & camera...
          </span>
        </div>

        {/* Hint */}
        <div className="glass-subtle rounded-xl px-5 py-3 inline-block">
          <p className="text-xs text-white/30">
            Please allow camera access when prompted
          </p>
        </div>

        {/* Keyboard shortcuts hint */}
        <div className="mt-8 flex items-center justify-center gap-4 text-[10px] text-white/20">
          <span>
            <kbd className="glass-subtle px-1.5 py-0.5 rounded text-white/40 mr-1">Tab</kbd>
            Toggle sidebar
          </span>
          <span>
            <kbd className="glass-subtle px-1.5 py-0.5 rounded text-white/40 mr-1">⌘Z</kbd>
            Undo
          </span>
        </div>
      </div>
    </div>
  );
}
