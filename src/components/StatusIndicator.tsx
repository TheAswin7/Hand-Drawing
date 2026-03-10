/**
 * StatusIndicator.tsx
 * ───────────────────
 * Minimal status badge showing:
 *   - Camera connection status
 *   - Hand tracking status
 *   - Current gesture state
 */

import React from "react";

interface StatusIndicatorProps {
  isReady: boolean;
  isTracking: boolean;
  isDrawing: boolean;
  isPinching: boolean;
  error: string | null;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  isReady,
  isTracking,
  isDrawing,
  isPinching,
  error,
}) => {
  // Determine status
  let statusColor = "bg-yellow-500";
  let statusText = "Initializing...";
  let glowColor = "rgba(234, 179, 8, 0.5)";

  if (error) {
    statusColor = "bg-red-500";
    statusText = "Error";
    glowColor = "rgba(239, 68, 68, 0.5)";
  } else if (!isReady) {
    statusColor = "bg-yellow-500";
    statusText = "Loading AI Model...";
    glowColor = "rgba(234, 179, 8, 0.5)";
  } else if (!isTracking) {
    statusColor = "bg-amber-500";
    statusText = "Show your hand";
    glowColor = "rgba(245, 158, 11, 0.5)";
  } else if (isDrawing) {
    statusColor = "bg-cyan-400";
    statusText = "Drawing ✨";
    glowColor = "rgba(0, 245, 255, 0.5)";
  } else if (isPinching) {
    statusColor = "bg-purple-400";
    statusText = "Pinching";
    glowColor = "rgba(168, 85, 247, 0.5)";
  } else {
    statusColor = "bg-green-400";
    statusText = "Hand Detected";
    glowColor = "rgba(74, 222, 128, 0.5)";
  }

  return (
    <div className="fixed top-4 right-4 z-50 animate-fade-in">
      <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-3">
        {/* Pulsing dot */}
        <div className="relative flex items-center justify-center">
          <div
            className={`w-2.5 h-2.5 rounded-full ${statusColor} relative z-10`}
            style={{
              boxShadow: `0 0 8px ${glowColor}`,
            }}
          />
          {(isTracking || !isReady) && !error && (
            <div
              className={`absolute w-2.5 h-2.5 rounded-full ${statusColor} animate-ping opacity-60`}
            />
          )}
        </div>

        {/* Status text */}
        <span className="text-xs font-medium text-white/70 tracking-wide">
          {statusText}
        </span>

        {/* FPS indicator (when tracking) */}
        {isTracking && (
          <div className="flex items-center gap-1 ml-1 pl-2 border-l border-white/10">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400/60" />
            <span className="text-[10px] text-white/30 font-mono">LIVE</span>
          </div>
        )}
      </div>

      {/* Error message */}
      {error && (
        <div className="glass mt-2 rounded-xl px-4 py-3 max-w-xs animate-fade-in">
          <p className="text-xs text-red-400/80 leading-relaxed">{error}</p>
          <p className="text-[10px] text-white/30 mt-1.5">
            Please allow camera access and reload.
          </p>
        </div>
      )}
    </div>
  );
};
