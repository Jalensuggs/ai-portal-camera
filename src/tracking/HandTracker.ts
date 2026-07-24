import {
  FilesetResolver,
  HandLandmarker,
  type HandLandmarkerResult,
} from '@mediapipe/tasks-vision'
import { mapHands } from './LandmarkMapper'
import type { TrackingFrame } from './trackingTypes'

const WASM_ROOT = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'

export class HandTracker {
  private landmarker: HandLandmarker | null = null
  private lastVideoTime = -1

  async initialize() {
    if (this.landmarker) return
    const vision = await FilesetResolver.forVisionTasks(WASM_ROOT)
    this.landmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: MODEL_URL,
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.6,
      minHandPresenceConfidence: 0.6,
      minTrackingConfidence: 0.6,
    })
  }

  detect(video: HTMLVideoElement, timestamp: number): TrackingFrame | null {
    if (!this.landmarker || video.currentTime === this.lastVideoTime || video.readyState < 2) return null
    this.lastVideoTime = video.currentTime
    const started = performance.now()
    const result: HandLandmarkerResult = this.landmarker.detectForVideo(video, timestamp)
    return {
      hands: mapHands(result, true),
      timestamp,
      latencyMs: performance.now() - started,
    }
  }

  close() {
    this.landmarker?.close()
    this.landmarker = null
    this.lastVideoTime = -1
  }
}
