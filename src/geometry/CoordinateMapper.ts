import type { Point } from './Point'
import type { Quadrilateral } from './Quadrilateral'

export function mirrorPoint(point: Point): Point {
  return { x: 1 - point.x, y: point.y }
}

export function normalizedToPixels(point: Point, width: number, height: number): Point {
  return { x: point.x * width, y: point.y * height }
}

export function mapQuadToPixels(quad: Quadrilateral, width: number, height: number): Quadrilateral {
  return {
    topLeft: normalizedToPixels(quad.topLeft, width, height),
    topRight: normalizedToPixels(quad.topRight, width, height),
    bottomRight: normalizedToPixels(quad.bottomRight, width, height),
    bottomLeft: normalizedToPixels(quad.bottomLeft, width, height),
  }
}
