import { describe, expect, it } from 'vitest'
import { applyHomography, computeHomography, quadHomographies } from './Homography'

const unit = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }]

describe('homography', () => {
  it.each([
    ['axis-aligned rectangle', [{ x: 2, y: 3 }, { x: 6, y: 3 }, { x: 6, y: 5 }, { x: 2, y: 5 }]],
    ['rotated rectangle', [{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: 2, y: 1 }, { x: 1, y: 2 }]],
    ['trapezoid', [{ x: 0.2, y: 0 }, { x: 0.8, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }]],
    ['mirrored coordinates', [{ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }]],
  ])('maps all corners of a %s', (_name, destination) => {
    const matrix = computeHomography(unit, destination)
    expect(matrix).not.toBeNull()
    unit.forEach((point, index) => {
      const mapped = applyHomography(matrix!, point)
      expect(mapped?.x).toBeCloseTo(destination[index].x)
      expect(mapped?.y).toBeCloseTo(destination[index].y)
    })
  })

  it('protects against singular and tiny inputs', () => {
    const collapsed = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }]
    expect(computeHomography(unit, collapsed)).toBeNull()
  })

  it('rejects a self-intersecting quadrilateral', () => {
    expect(quadHomographies({
      topLeft: { x: 0, y: 0 },
      topRight: { x: 1, y: 1 },
      bottomRight: { x: 1, y: 0 },
      bottomLeft: { x: 0, y: 1 },
    })).toBeNull()
  })
})
