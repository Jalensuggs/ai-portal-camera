import { describe, expect, it } from 'vitest'
import type { Quadrilateral } from '../geometry/Quadrilateral'
import { GestureStateMachine } from './GestureStateMachine'
import { ema, OneEuroFilter, QuadrilateralSmoother } from './LandmarkSmoother'

const quad: Quadrilateral = {
  topLeft: { x: 0.2, y: 0.2 },
  topRight: { x: 0.8, y: 0.2 },
  bottomRight: { x: 0.8, y: 0.8 },
  bottomLeft: { x: 0.2, y: 0.8 },
}

describe('gesture state machine', () => {
  it('requires stable frames before activation', () => {
    const machine = new GestureStateMachine(3, 300)
    expect(machine.update(true, quad, 0).state).toBe('CANDIDATE')
    expect(machine.update(true, quad, 16).state).toBe('CANDIDATE')
    expect(machine.update(true, quad, 32).state).toBe('ACTIVE')
  })

  it('preserves the last quad through a grace period', () => {
    const machine = new GestureStateMachine(2, 300)
    machine.update(true, quad, 0)
    machine.update(true, quad, 16)
    expect(machine.update(false, null, 50)).toMatchObject({ state: 'GRACE_PERIOD', quadrilateral: quad })
    expect(machine.update(false, null, 200).state).toBe('GRACE_PERIOD')
    expect(machine.update(true, quad, 220).state).toBe('ACTIVE')
  })

  it('returns to idle after grace expires', () => {
    const machine = new GestureStateMachine(2, 300)
    machine.update(true, quad, 0)
    machine.update(true, quad, 16)
    machine.update(false, null, 20)
    expect(machine.update(false, null, 321).state).toBe('IDLE')
  })
})

describe('landmark smoothing', () => {
  it('calculates EMA', () => expect(ema(10, 0, 0.25)).toBe(2.5))

  it('smooths a static One Euro signal and follows motion', () => {
    const filter = new OneEuroFilter(1, 0.1, 1)
    expect(filter.filter(0, 0)).toBe(0)
    const result = filter.filter(1, 16)
    expect(result).toBeGreaterThan(0)
    expect(result).toBeLessThan(1)
  })

  it('smooths each quadrilateral coordinate independently', () => {
    const smoother = new QuadrilateralSmoother()
    expect(smoother.filter(quad, 0)).toEqual(quad)
    const moved = smoother.filter({ ...quad, topLeft: { x: 0.4, y: 0.4 } }, 16)
    expect(moved.topLeft.x).toBeGreaterThan(0.2)
    expect(moved.topLeft.x).toBeLessThan(0.4)
    expect(moved.topRight).toEqual(quad.topRight)
  })
})
