export const PORTAL_CONFIG = {
  minConfidence: 0.6,
  minArea: 0.012,
  maxArea: 0.8,
  minEdge: 0.03,
  minAspectRatio: 0.12,
  maxAspectRatio: 4,
  minPalmDistance: 0.07,
  stableFrames: 7,
  gracePeriodMs: 320,
  oneEuro: {
    minCutoff: 1.4,
    beta: 0.035,
    derivativeCutoff: 1,
  },
  detectionIntervalMs: 40,
} as const
