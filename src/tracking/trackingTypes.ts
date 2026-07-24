import type { NormalizedLandmark } from '@mediapipe/tasks-vision'

export type TrackedHand = {
  landmarks: NormalizedLandmark[]
  confidence: number
  handedness?: string
  palmCenter: { x: number; y: number }
}

export type TrackingFrame = {
  hands: TrackedHand[]
  timestamp: number
  latencyMs: number
}

export type TrackingStats = {
  fps: number
  latencyMs: number
}
