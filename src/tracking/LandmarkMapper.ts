import type { HandLandmarkerResult, NormalizedLandmark } from '@mediapipe/tasks-vision'
import type { TrackedHand } from './trackingTypes'

const PALM_INDICES = [0, 5, 9, 13, 17] as const

export function palmCenter(landmarks: NormalizedLandmark[]) {
  const sum = PALM_INDICES.reduce(
    (result, index) => ({
      x: result.x + (landmarks[index]?.x ?? 0),
      y: result.y + (landmarks[index]?.y ?? 0),
    }),
    { x: 0, y: 0 },
  )
  return { x: sum.x / PALM_INDICES.length, y: sum.y / PALM_INDICES.length }
}

export function mapHands(result: HandLandmarkerResult, mirrored = true): TrackedHand[] {
  return result.landmarks
    .map((rawLandmarks, index) => {
      const landmarks = rawLandmarks.map((point) => ({
        ...point,
        x: mirrored ? 1 - point.x : point.x,
      }))
      const category = result.handedness[index]?.[0]
      return {
        landmarks,
        confidence: category?.score ?? 1,
        handedness: category?.categoryName,
        palmCenter: palmCenter(landmarks),
      }
    })
    .sort((a, b) => a.palmCenter.x - b.palmCenter.x)
}
