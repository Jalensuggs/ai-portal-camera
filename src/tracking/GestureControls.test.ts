import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import { describe, expect, it } from 'vitest'
import type { Quadrilateral } from '../geometry/Quadrilateral'
import { GestureControls } from './GestureControls'
import type { GestureStateSnapshot } from './GestureStateMachine'
import type { TrackedHand } from './trackingTypes'

const quad: Quadrilateral = {
  topLeft: { x: 0.2, y: 0.2 },
  topRight: { x: 0.8, y: 0.2 },
  bottomRight: { x: 0.8, y: 0.8 },
  bottomLeft: { x: 0.2, y: 0.8 },
}

function hand(centerX: number, pinched: boolean): TrackedHand {
  const landmarks = Array.from(
    { length: 21 },
    () => ({ x: centerX, y: 0.5, z: 0, visibility: 1 }),
  ) as NormalizedLandmark[]
  landmarks[5] = { x: centerX - 0.05, y: 0.5, z: 0, visibility: 1 }
  landmarks[17] = { x: centerX + 0.05, y: 0.5, z: 0, visibility: 1 }
  landmarks[8] = { x: centerX, y: 0.3, z: 0, visibility: 1 }
  landmarks[12] = { x: centerX + (pinched ? 0.01 : 0.06), y: 0.3, z: 0, visibility: 1 }
  return { landmarks, confidence: 1, palmCenter: { x: centerX, y: 0.5 } }
}

const active: GestureStateSnapshot = {
  state: 'ACTIVE',
  quadrilateral: quad,
  opacity: 1,
  stableFrames: 7,
}

describe('GestureControls', () => {
  it('maps left and right index-middle pinches to filter navigation', () => {
    expect(new GestureControls().update([hand(0.25, true), hand(0.75, false)], active, 0).action)
      .toBe('previous-effect')
    expect(new GestureControls().update([hand(0.25, false), hand(0.75, true)], active, 0).action)
      .toBe('next-effect')
  })

  it('allows another filter action after a 250ms cooldown', () => {
    const controls = new GestureControls()
    const openHands = [hand(0.25, false), hand(0.75, false)]
    const leftPinch = [hand(0.25, true), hand(0.75, false)]
    expect(controls.update(leftPinch, active, 0).action).toBe('previous-effect')
    controls.update(openHands, active, 100)
    expect(controls.update(openHands, active, 249).action).toBeNull()
    expect(controls.update(leftPinch, active, 250).action).toBe('previous-effect')
  })

  it('waits five seconds, counts down 3-2-1, then captures at eight seconds', () => {
    const controls = new GestureControls()
    const hands = [hand(0.25, false), hand(0.75, false)]
    expect(controls.update(hands, active, 0).captureProgress).toBe(0)
    expect(controls.update(hands, active, 4999).captureCountdown).toBeNull()
    expect(controls.update(hands, active, 5000).captureCountdown).toBe(3)
    expect(controls.update(hands, active, 6001).captureCountdown).toBe(2)
    expect(controls.update(hands, active, 7001).captureCountdown).toBe(1)
    expect(controls.update(hands, active, 8000).action).toBe('capture')
    expect(controls.update(hands, active, 8300).action).toBeNull()
  })

  it('does not trigger controls while portal is inactive', () => {
    const controls = new GestureControls()
    expect(controls.update(
      [hand(0.25, true), hand(0.75, false)],
      { ...active, state: 'CANDIDATE' },
      0,
    )).toEqual({ action: null, captureProgress: 0, captureCountdown: null })
  })
})
