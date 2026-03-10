/**
 * Sidebar.tsx
 * ───────────
 * Premium glassmorphism sidebar with:
 *   - Brush thickness slider
 *   - Glow intensity slider
 *   - Color palette with neon presets
 *   - Undo / Clear controls
 *   - Gesture guide
 */

import React, { useState } from "react";
import type { BrushSettings } from "../hooks/useDrawingCanvas";

/* ─── Neon Color Presets ─── */
const COLOR_PRESETS = [
  { name: "Cyan", value: "#00f5ff" },
  { name: "Purple", value: "#a855f7" },
  { name: "Pink", value: "#ec4899" },
  { name: "Green", value: "#22d3ee" },
  { name: "Orange", value: "#f97316" },
  { name: "Yellow", value: "#facc15" },
  { name: "Red", value: "#ef4444" },
  { name: "White", value: "#ffffff" },
  { name: "Blue", value: "#3b82f6" },
  { name: "Lime", value: "#84cc16" },
];

interface SidebarProps {
  brush: BrushSettings;
  onBrushChange: (settings: Partial<BrushSettings>) => void;
  onClear: () => void;
  onUndo: () => void;
  strokeCount: number;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  brush,
  onBrushChange,
  onClear,
  onUndo,
  strokeCount,
  isCollapsed,
  onToggleCollapse,
}) => {
  const [showGuide, setShowGuide] = useState(false);

  return (
    <>
      {/* Toggle Button (always visible) */}
      <button
        onClick={onToggleCollapse}
        className="fixed top-4 left-4 z-50 glass rounded-xl p-2.5
                   hover:bg-white/5 transition-all duration-300 group"
        title={isCollapsed ? "Open Controls" : "Close Controls"}
      >
        <svg
          className={`w-5 h-5 text-cyan-400 transition-transform duration-300 ${
            isCollapsed ? "" : "rotate-180"
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d={
              isCollapsed
                ? "M13 5l7 7-7 7M5 5l7 7-7 7"
                : "M11 19l-7-7 7-7M19 19l-7-7 7-7"
            }
          />
        </svg>
      </button>

      {/* Sidebar Panel */}
      <div
        className={`fixed top-0 left-0 h-full z-40 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]
          ${isCollapsed ? "-translate-x-full" : "translate-x-0"}`}
        style={{ width: 280 }}
      >
        <div className="glass h-full flex flex-col py-16 px-5 overflow-y-auto">
          {/* ─── Logo / Title ─── */}
          <div className="mb-8 animate-fade-in">
            <h1 className="text-xl font-bold tracking-tight">
              <span className="text-cyan-400 glow-text">Air</span>
              <span className="text-white">Canvas</span>
            </h1>
            <p className="text-xs text-white/40 mt-1 tracking-wide">
              AI-POWERED HAND DRAWING
            </p>
          </div>

          {/* ─── Color Palette ─── */}
          <Section title="Color">
            <div className="grid grid-cols-5 gap-2">
              {COLOR_PRESETS.map((color) => (
                <button
                  key={color.value}
                  onClick={() => onBrushChange({ color: color.value })}
                  className={`w-9 h-9 rounded-lg transition-all duration-200 hover:scale-110
                    ${
                      brush.color === color.value
                        ? "ring-2 ring-white/40 scale-110"
                        : "ring-1 ring-white/10"
                    }`}
                  style={{
                    backgroundColor: color.value,
                    boxShadow:
                      brush.color === color.value
                        ? `0 0 16px ${color.value}60, 0 0 4px ${color.value}40`
                        : `0 0 6px ${color.value}20`,
                  }}
                  title={color.name}
                />
              ))}
            </div>
          </Section>

          {/* ─── Brush Thickness ─── */}
          <Section title="Brush Size">
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="1"
                max="20"
                step="0.5"
                value={brush.thickness}
                onChange={(e) =>
                  onBrushChange({ thickness: parseFloat(e.target.value) })
                }
                className="flex-1"
              />
              <span className="text-xs text-white/60 w-8 text-right font-mono">
                {brush.thickness.toFixed(1)}
              </span>
            </div>
            {/* Preview circle */}
            <div className="flex items-center justify-center mt-3 h-12">
              <div
                className="rounded-full transition-all duration-200"
                style={{
                  width: brush.thickness * 3,
                  height: brush.thickness * 3,
                  backgroundColor: brush.color,
                  boxShadow: `0 0 ${brush.glow * 12}px ${brush.color}80, 0 0 ${brush.glow * 4}px ${brush.color}`,
                }}
              />
            </div>
          </Section>

          {/* ─── Glow Intensity ─── */}
          <Section title="Glow Intensity">
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="0"
                max="5"
                step="0.1"
                value={brush.glow}
                onChange={(e) =>
                  onBrushChange({ glow: parseFloat(e.target.value) })
                }
                className="flex-1"
              />
              <span className="text-xs text-white/60 w-8 text-right font-mono">
                {brush.glow.toFixed(1)}
              </span>
            </div>
          </Section>

          {/* ─── Opacity ─── */}
          <Section title="Opacity">
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="0.1"
                max="1"
                step="0.05"
                value={brush.opacity}
                onChange={(e) =>
                  onBrushChange({ opacity: parseFloat(e.target.value) })
                }
                className="flex-1"
              />
              <span className="text-xs text-white/60 w-8 text-right font-mono">
                {Math.round(brush.opacity * 100)}%
              </span>
            </div>
          </Section>

          {/* ─── Actions ─── */}
          <Section title="Actions">
            <div className="flex gap-2">
              <ActionButton
                onClick={onUndo}
                disabled={strokeCount === 0}
                icon={
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a5 5 0 015 5v2M3 10l4-4M3 10l4 4" />
                  </svg>
                }
                label="Undo"
              />
              <ActionButton
                onClick={onClear}
                disabled={strokeCount === 0}
                icon={
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                }
                label="Clear"
                danger
              />
            </div>
            <p className="text-xs text-white/30 mt-2 text-center">
              {strokeCount} stroke{strokeCount !== 1 ? "s" : ""}
            </p>
          </Section>

          {/* ─── Spacer ─── */}
          <div className="flex-1" />

          {/* ─── Gesture Guide ─── */}
          <div className="mt-4">
            <button
              onClick={() => setShowGuide(!showGuide)}
              className="w-full flex items-center justify-between text-xs text-white/40
                         hover:text-white/60 transition-colors py-2"
            >
              <span>Gesture Guide</span>
              <svg
                className={`w-3 h-3 transition-transform ${showGuide ? "rotate-180" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {showGuide && (
              <div className="glass-subtle rounded-xl p-3 mt-1 space-y-2 animate-fade-in text-xs">
                <GestureItem
                  emoji="☝️"
                  title="Index Finger Up"
                  desc="Raise only index finger to draw"
                />
                <GestureItem
                  emoji="🤌"
                  title="Pinch"
                  desc="Pinch thumb + index to select"
                />
                <GestureItem
                  emoji="✋"
                  title="Open Hand"
                  desc="Open hand to stop drawing"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

/* ─── Sub-components ─── */

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-5 animate-fade-in">
      <h3 className="text-[10px] uppercase tracking-[0.15em] text-white/30 mb-2.5 font-medium">
        {title}
      </h3>
      {children}
    </div>
  );
}

function ActionButton({
  onClick,
  disabled,
  icon,
  label,
  danger,
}: {
  onClick: () => void;
  disabled: boolean;
  icon: React.ReactNode;
  label: string;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex-1 flex items-center justify-center gap-1.5 glass-subtle rounded-lg
        py-2.5 text-xs font-medium transition-all duration-200
        disabled:opacity-30 disabled:cursor-not-allowed
        ${
          danger
            ? "hover:bg-red-500/10 hover:border-red-500/20 text-red-400/80"
            : "hover:bg-cyan-500/10 hover:border-cyan-500/20 text-cyan-400/80"
        }`}
    >
      {icon}
      {label}
    </button>
  );
}

function GestureItem({
  emoji,
  title,
  desc,
}: {
  emoji: string;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex items-start gap-2">
      <span className="text-base leading-none mt-0.5">{emoji}</span>
      <div>
        <p className="text-white/70 font-medium">{title}</p>
        <p className="text-white/30">{desc}</p>
      </div>
    </div>
  );
}
