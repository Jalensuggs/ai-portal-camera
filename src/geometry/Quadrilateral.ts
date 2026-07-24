import type { Point } from './Point'

export type Quadrilateral = {
  topLeft: Point
  topRight: Point
  bottomRight: Point
  bottomLeft: Point
}

export function quadrilateralPoints(quad: Quadrilateral): [Point, Point, Point, Point] {
  return [quad.topLeft, quad.topRight, quad.bottomRight, quad.bottomLeft]
}

export function quadrilateralArea(quad: Quadrilateral) {
  const points = quadrilateralPoints(quad)
  return Math.abs(
    points.reduce((sum, point, index) => {
      const next = points[(index + 1) % points.length]
      return sum + point.x * next.y - next.x * point.y
    }, 0) / 2,
  )
}

export function sortPoints(points: Point[]): Quadrilateral {
  if (points.length !== 4) throw new Error('A quadrilateral requires exactly four points')
  const center = points.reduce((sum, point) => ({ x: sum.x + point.x / 4, y: sum.y + point.y / 4 }), { x: 0, y: 0 })
  const ordered = [...points].sort(
    (a, b) => Math.atan2(a.y - center.y, a.x - center.x) - Math.atan2(b.y - center.y, b.x - center.x),
  )
  const start = ordered.reduce((best, point, index) => {
    const current = point.x + point.y
    return current < best.score ? { score: current, index } : best
  }, { score: Number.POSITIVE_INFINITY, index: 0 }).index
  const rotated = [...ordered.slice(start), ...ordered.slice(0, start)]
  return { topLeft: rotated[0], topRight: rotated[1], bottomRight: rotated[2], bottomLeft: rotated[3] }
}
