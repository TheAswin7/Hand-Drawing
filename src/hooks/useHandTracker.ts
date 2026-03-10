/**
 * useHandTracker.ts
 * ─────────────────
 * Core hook for MediaPipe Hands integration.
 * Tracks the user's hand landmarks via webcam and exposes:
 *   - Index finger tip coordinates (normalized 0–1)
 *   - Whether a "drawing" gesture is detected (index up, others folded)
 *   - Whether a "pinch" gesture is detected (thumb + index close)
 *   - Connection/tracking status
 *
 * Uses requestAnimationFrame-based processing for smooth performance.
 */

import { useCallback, useEffect, useRef, useState } from "react";

/* ─── Types ─── */
export interface HandPoint {
  x: number; // Normalized 0–1
  y: number; // Normalized 0–1
  z: number; // Depth
}

export interface HandTrackerState {
  /** Whether MediaPipe has loaded and is processing */
  isReady: boolean;
  /** Whether a hand is currently detected */
  isTracking: boolean;
  /** Current index finger tip position (normalized) */
  indexTip: HandPoint | null;
  /** Whether the "draw" gesture is active (index finger raised) */
  isDrawing: boolean;
  /** Whether a pinch gesture is active (thumb + index close) */
  isPinching: boolean;
  /** All 21 landmarks for advanced use */
  landmarks: HandPoint[] | null;
  /** Error message if initialization fails */
  error: string | null;
}

/* ─── Landmark indices (MediaPipe Hands) ─── */
const THUMB_TIP = 4;
const INDEX_TIP = 8;
const INDEX_MCP = 5;
const MIDDLE_TIP = 12;
const MIDDLE_MCP = 9;
const RING_TIP = 16;
const RING_MCP = 13;
const PINKY_TIP = 20;
const PINKY_MCP = 17;

/* ─── Gesture detection helpers ─── */

/** Check if a finger is extended (tip is above MCP joint — y-axis inverted) */
function isFingerExtended(
  landmarks: HandPoint[],
  tipIdx: number,
  mcpIdx: number
): boolean {
  return landmarks[tipIdx].y < landmarks[mcpIdx].y - 0.02;
}

/** Euclidean distance between two landmarks */
function distance(a: HandPoint, b: HandPoint): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2);
}

/** Detect "index finger raised" gesture: index extended, others folded */
function detectDrawGesture(landmarks: HandPoint[]): boolean {
  const indexUp = isFingerExtended(landmarks, INDEX_TIP, INDEX_MCP);
  const middleDown = !isFingerExtended(landmarks, MIDDLE_TIP, MIDDLE_MCP);
  const ringDown = !isFingerExtended(landmarks, RING_TIP, RING_MCP);
  const pinkyDown = !isFingerExtended(landmarks, PINKY_TIP, PINKY_MCP);

  return indexUp && middleDown && ringDown && pinkyDown;
}

/** Detect pinch gesture: thumb tip and index tip are close together */
function detectPinch(landmarks: HandPoint[]): boolean {
  const dist = distance(landmarks[THUMB_TIP], landmarks[INDEX_TIP]);
  return dist < 0.06; // Threshold tuned for natural pinching
}

/* ─── Hook ─── */
export function useHandTracker(
  videoRef: React.RefObject<HTMLVideoElement | null>
): HandTrackerState {
  const [state, setState] = useState<HandTrackerState>({
    isReady: false,
    isTracking: false,
    indexTip: null,
    isDrawing: false,
    isPinching: false,
    landmarks: null,
    error: null,
  });

  // Refs for mutable tracking state (avoids re-renders in RAF loop)
  const handsRef = useRef<any>(null);
  const cameraRef = useRef<any>(null);
  const rafRef = useRef<number>(0);
  const latestResultsRef = useRef<any>(null);

  // Process results from MediaPipe
  const onResults = useCallback((results: any) => {
    latestResultsRef.current = results;

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      const landmarks: HandPoint[] = results.multiHandLandmarks[0].map(
        (lm: any) => ({
          x: lm.x,
          y: lm.y,
          z: lm.z,
        })
      );

      const indexTip = landmarks[INDEX_TIP];
      const isDrawGesture = detectDrawGesture(landmarks);
      const isPinchGesture = detectPinch(landmarks);

      setState((prev) => ({
        ...prev,
        isTracking: true,
        indexTip,
        isDrawing: isDrawGesture,
        isPinching: isPinchGesture,
        landmarks,
      }));
    } else {
      setState((prev) => ({
        ...prev,
        isTracking: false,
        indexTip: null,
        isDrawing: false,
        isPinching: false,
        landmarks: null,
      }));
    }
  }, []);

  // Initialize MediaPipe Hands
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const video = videoRef.current;
        if (!video) return;

        // Dynamically import MediaPipe
        const { Hands } = await import("@mediapipe/hands");
        const { Camera } = await import("@mediapipe/camera_utils");

        if (cancelled) return;

        // Create Hands instance
        const hands = new Hands({
          locateFile: (file: string) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
        });

        hands.setOptions({
          maxNumHands: 1,
          modelComplexity: 1,
          minDetectionConfidence: 0.7,
          minTrackingConfidence: 0.6,
        });

        hands.onResults(onResults);

        handsRef.current = hands;

        // Create Camera
        const camera = new Camera(video, {
          onFrame: async () => {
            if (handsRef.current && video.readyState >= 2) {
              await handsRef.current.send({ image: video });
            }
          },
          width: 1280,
          height: 720,
        });

        cameraRef.current = camera;

        await camera.start();

        if (!cancelled) {
          setState((prev) => ({ ...prev, isReady: true, error: null }));
        }
      } catch (err: any) {
        console.error("Hand tracker initialization error:", err);
        if (!cancelled) {
          setState((prev) => ({
            ...prev,
            error: err.message || "Failed to initialize hand tracking",
          }));
        }
      }
    }

    init();

    return () => {
      cancelled = true;
      if (cameraRef.current) {
        cameraRef.current.stop();
      }
      if (handsRef.current) {
        handsRef.current.close();
      }
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [videoRef, onResults]);

  return state;
}
