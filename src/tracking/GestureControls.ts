import { distance } from '../geometry/Point'
import { quadrilateralPoints, type Quadrilateral } from '../geometry/Quadrilateral'
import type { GestureStateSnapshot } from './GestureStateMachine'
import type { TrackedHand } from './trackingTypes'

export type HandControlAction = 'previous-effect' | 'next-effect' | 'capture'

export type HandControlResult = {
  action: HandControlAction | null
  captureProgress: number
  captureCountdown: number | null
}

const PINCH_THRESHOLD = 0.18
const RELEASE_THRESHOLD = 0.34
const FILTER_COOLDOWN_MS = 250
const CAPTURE_HOLD_MS = 8000
const CAPTURE_COUNTDOWN_MS = 3000
const STABLE_MOVEMENT = 0.009
const REARM_MOVEMENT = 0.025

function indexMiddleRatio(hand: TrackedHand) {
  const palmWidth = distance(hand.landmarks[5], hand.landmarks[17])
  if (palmWidth < 0.001) return Number.POSITIVE_INFINITY
  return distance(hand.landmarks[8], hand.landmarks[12]) / palmWidth
}

function maximumMovement(previous: Quadrilateral, current: Quadrilateral) {
  const before = quadrilateralPoints(previous)
  const after = quadrilateralPoints(current)
  return Math.max(...before.map((point, index) => distance(point, after[index])))
}

export class GestureControls {
  private leftPinched = false
  private rightPinched = false
  private lastFilterActionAt = -Infinity
  private stableSince = 0
  private previousQuad: Quadrilateral | null = null
  private captured = false

  update(
    hands: TrackedHand[],
    gesture: GestureStateSnapshot,
    timestamp: number,
  ): HandControlResult {
    if (gesture.state !== 'ACTIVE' || !gesture.quadrilateral || hands.length !== 2) {
      this.resetPortalHold()
      this.leftPinched = false
      this.rightPinched = false
      return { action: null, captureProgress: 0, captureCountdown: null }
    }

    const sortedHands = [...hands].sort((a, b) => a.palmCenter.x - b.palmCenter.x)
    const leftRatio = indexMiddleRatio(sortedHands[0])
    const rightRatio = indexMiddleRatio(sortedHands[1])
    let action: HandControlAction | null = null

    if (timestamp - this.lastFilterActionAt >= FILTER_COOLDOWN_MS) {
      if (leftRatio < PINCH_THRESHOLD && !this.leftPinched) {
        action = 'previous-effect'
        this.lastFilterActionAt = timestamp
      } else if (rightRatio < PINCH_THRESHOLD && !this.rightPinched) {
        action = 'next-effect'
        this.lastFilterActionAt = timestamp
      }
    }
    if (leftRatio < PINCH_THRESHOLD) this.leftPinched = true
    else if (leftRatio > RELEASE_THRESHOLD) this.leftPinched = false
    if (rightRatio < PINCH_THRESHOLD) this.rightPinched = true
    else if (rightRatio > RELEASE_THRESHOLD) this.rightPinched = false

    if (!this.previousQuad) {
      this.previousQuad = gesture.quadrilateral
      this.stableSince = timestamp
    } else {
      const movement = maximumMovement(this.previousQuad, gesture.quadrilateral)
      this.previousQuad = gesture.quadrilateral
      if (movement > STABLE_MOVEMENT) this.stableSince = timestamp
      if (movement > REARM_MOVEMENT) this.captured = false
    }

    const stableDuration = timestamp - this.stableSince
    const countdownStarted = stableDuration >= CAPTURE_HOLD_MS - CAPTURE_COUNTDOWN_MS
    const captureProgress = this.captured || !countdownStarted
      ? 0
      : Math.min(1, (stableDuration - (CAPTURE_HOLD_MS - CAPTURE_COUNTDOWN_MS)) / CAPTURE_COUNTDOWN_MS)
    const captureCountdown = this.captured || !countdownStarted
      ? null
      : Math.max(1, Math.ceil((CAPTURE_HOLD_MS - stableDuration) / 1000))
    if (!action && stableDuration >= CAPTURE_HOLD_MS && !this.captured) {
      action = 'capture'
      this.captured = true
    }
    return {
      action,
      captureProgress: this.captured ? 0 : captureProgress,
      captureCountdown: this.captured ? null : captureCountdown,
    }
  }

  private resetPortalHold() {
    this.stableSince = 0
    this.previousQuad = null
    this.captured = false
  }
}
