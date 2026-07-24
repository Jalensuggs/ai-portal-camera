import { describe, expect, it } from 'vitest'
import { mirrorPoint } from './CoordinateMapper'
import { isSelfIntersecting, segmentsIntersect, validateQuadrilateral } from './PolygonValidation'
import { quadrilateralArea, sortPoints, type Quadrilateral } from './Quadrilateral'

const square: Quadrilateral = {
  topLeft: { x: 0.1, y: 0.1 },
  topRight: { x: 0.5, y: 0.1 },
  bottomRight: { x: 0.5, y: 0.5 },
  bottomLeft: { x: 0.1, y: 0.5 },
}

describe('quadrilateral geometry', () => {
  it('calculates polygon area', () => {
    expect(quadrilateralArea(square)).toBeCloseTo(0.16)
  })

  it('orders arbitrary points clockwise from top left', () => {
    expect(sortPoints([square.bottomRight, square.topLeft, square.bottomLeft, square.topRight])).toEqual(square)
  })

  it('detects crossing segments and self-intersection', () => {
    expect(segmentsIntersect({ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 1, y: 0 }, { x: 0, y: 1 })).toBe(true)
    expect(isSelfIntersecting({
      topLeft: square.topLeft,
      topRight: square.bottomRight,
      bottomRight: square.topRight,
      bottomLeft: square.bottomLeft,
    })).toBe(true)
  })

  it('validates area, edges and aspect ratio', () => {
    expect(validateQuadrilateral(square, {
      minArea: 0.03, maxArea: 0.8, minEdge: 0.06, minAspectRatio: 0.25, maxAspectRatio: 4,
    })).toBe(true)
    expect(validateQuadrilateral({ ...square, topRight: { x: 0.11, y: 0.1 } }, {
      minArea: 0.03, maxArea: 0.8, minEdge: 0.06, minAspectRatio: 0.25, maxAspectRatio: 4,
    })).toBe(false)
  })

  it('mirrors normalized x coordinates', () => {
    expect(mirrorPoint({ x: 0.2, y: 0.7 })).toEqual({ x: 0.8, y: 0.7 })
  })
})
