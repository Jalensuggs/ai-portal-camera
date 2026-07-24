import { GestureStateMachine, type GestureStateSnapshot } from '../tracking/GestureStateMachine'
import { HandTracker } from '../tracking/HandTracker'
import { QuadrilateralSmoother } from '../tracking/LandmarkSmoother'
import { detectPortalGesture } from '../tracking/PortalGestureDetector'
import { PORTAL_CONFIG } from '../tracking/portalConfig'
import type { TrackedHand, TrackingStats } from '../tracking/trackingTypes'
import { WebGLRenderer } from './WebGLRenderer'

export type RuntimeStats = TrackingStats & { renderFps: number }

export class FrameLoop {
  private renderRequest = 0
  private detectionTimer = 0
  private running = false
  private hands: TrackedHand[] = []
  private gesture: GestureStateSnapshot = { state: 'IDLE', quadrilateral: null, opacity: 0, stableFrames: 0 }
  private readonly machine = new GestureStateMachine()
  private readonly smoother = new QuadrilateralSmoother(
    PORTAL_CONFIG.oneEuro.minCutoff,
    PORTAL_CONFIG.oneEuro.beta,
    PORTAL_CONFIG.oneEuro.derivativeCutoff,
  )
  private renderFrames = 0
  private trackingFrames = 0
  private lastStatsAt = performance.now()
  private stats: RuntimeStats = { renderFps: 0, fps: 0, latencyMs: 0 }

  constructor(
    private readonly video: HTMLVideoElement,
    private readonly tracker: HandTracker,
    private readonly renderer: WebGLRenderer,
    private readonly onUpdate?: (gesture: GestureStateSnapshot, stats: RuntimeStats, hands: TrackedHand[]) => void,
  ) {}

  start() {
    if (this.running) return
    this.running = true
    this.renderLoop()
    this.detectionLoop()
  }

  stop() {
    this.running = false
    cancelAnimationFrame(this.renderRequest)
    window.clearTimeout(this.detectionTimer)
  }

  private renderLoop = () => {
    if (!this.running) return
    if (!document.hidden) {
      const now = performance.now()
      this.renderer.render(this.video, this.gesture, this.hands, now)
      this.renderFrames++
      this.updateStats(now)
    }
    this.renderRequest = requestAnimationFrame(this.renderLoop)
  }

  private detectionLoop = () => {
    if (!this.running) return
    if (!document.hidden) {
      const now = performance.now()
      const frame = this.tracker.detect(this.video, now)
      if (frame) {
        this.hands = frame.hands
        const detection = detectPortalGesture(this.hands)
        const quad = detection.valid && detection.quadrilateral
          ? this.smoother.filter(detection.quadrilateral, now)
          : detection.quadrilateral
        this.gesture = this.machine.update(detection.valid, quad, now)
        this.stats.latencyMs = frame.latencyMs
        this.trackingFrames++
        this.onUpdate?.(this.gesture, this.stats, this.hands)
      }
    }
    this.detectionTimer = window.setTimeout(this.detectionLoop, PORTAL_CONFIG.detectionIntervalMs)
  }

  private updateStats(now: number) {
    const elapsed = now - this.lastStatsAt
    if (elapsed < 500) return
    this.stats = {
      ...this.stats,
      renderFps: (this.renderFrames * 1000) / elapsed,
      fps: (this.trackingFrames * 1000) / elapsed,
    }
    this.renderFrames = 0
    this.trackingFrames = 0
    this.lastStatsAt = now
    this.onUpdate?.(this.gesture, this.stats, this.hands)
  }
}
