import { distance, type Point } from './Point'
import { quadrilateralArea, quadrilateralPoints, type Quadrilateral } from './Quadrilateral'

function orientation(a: Point, b: Point, c: Point) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
}

export function segmentsIntersect(a: Point, b: Point, c: Point, d: Point) {
  const o1 = orientation(a, b, c)
  const o2 = orientation(a, b, d)
  const o3 = orientation(c, d, a)
  const o4 = orientation(c, d, b)
  return o1 * o2 < 0 && o3 * o4 < 0
}

export function isSelfIntersecting(quad: Quadrilateral) {
  const [tl, tr, br, bl] = quadrilateralPoints(quad)
  return segmentsIntersect(tl, tr, br, bl) || segmentsIntersect(tr, br, bl, tl)
}

export type QuadValidationOptions = {
  minArea: number
  maxArea: number
  minEdge: number
  minAspectRatio: number
  maxAspectRatio: number
}

export function validateQuadrilateral(quad: Quadrilateral, options: QuadValidationOptions) {
  const area = quadrilateralArea(quad)
  if (area < options.minArea || area > options.maxArea || isSelfIntersecting(quad)) return false
  const [tl, tr, br, bl] = quadrilateralPoints(quad)
  const edges = [distance(tl, tr), distance(tr, br), distance(br, bl), distance(bl, tl)]
  if (edges.some((length) => length < options.minEdge)) return false
  const width = (edges[0] + edges[2]) / 2
  const height = (edges[1] + edges[3]) / 2
  const aspect = width / height
  return aspect >= options.minAspectRatio && aspect <= options.maxAspectRatio
}
