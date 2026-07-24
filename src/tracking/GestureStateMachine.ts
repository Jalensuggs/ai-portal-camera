import type { Quadrilateral } from '../geometry/Quadrilateral'
import { PORTAL_CONFIG } from './portalConfig'

export type GestureState = 'IDLE' | 'CANDIDATE' | 'ACTIVE' | 'GRACE_PERIOD'

export type GestureStateSnapshot = {
  state: GestureState
  quadrilateral: Quadrilateral | null
  opacity: number
  stableFrames: number
}

export class GestureStateMachine {
  private state: GestureState = 'IDLE'
  private stableFrames = 0
  private lastValidQuad: Quadrilateral | null = null
  private lostAt = 0

  constructor(
    private readonly requiredStableFrames: number = PORTAL_CONFIG.stableFrames,
    private readonly gracePeriodMs: number = PORTAL_CONFIG.gracePeriodMs,
  ) {}

  update(valid: boolean, quad: Quadrilateral | null, timestamp: number): GestureStateSnapshot {
    if (valid && quad) this.lastValidQuad = quad

    switch (this.state) {
      case 'IDLE':
        if (valid) {
          this.state = 'CANDIDATE'
          this.stableFrames = 1
        }
        break
      case 'CANDIDATE':
        if (!valid) {
          this.reset()
        } else if (++this.stableFrames >= this.requiredStableFrames) {
          this.state = 'ACTIVE'
        }
        break
      case 'ACTIVE':
        if (!valid) {
          this.state = 'GRACE_PERIOD'
          this.lostAt = timestamp
        }
        break
      case 'GRACE_PERIOD':
        if (valid) {
          this.state = 'ACTIVE'
        } else if (timestamp - this.lostAt > this.gracePeriodMs) {
          this.reset()
        }
        break
    }
    return this.snapshot(timestamp)
  }

  getState() {
    return this.state
  }

  private reset() {
    this.state = 'IDLE'
    this.stableFrames = 0
    this.lastValidQuad = null
    this.lostAt = 0
  }

  private snapshot(timestamp: number): GestureStateSnapshot {
    let opacity = this.state === 'ACTIVE' ? 1 : this.state === 'CANDIDATE' ? 0.35 : 0
    if (this.state === 'GRACE_PERIOD') {
      opacity = Math.max(0, 1 - (timestamp - this.lostAt) / this.gracePeriodMs)
    }
    return {
      state: this.state,
      quadrilateral: this.lastValidQuad,
      opacity,
      stableFrames: this.stableFrames,
    }
  }
}
