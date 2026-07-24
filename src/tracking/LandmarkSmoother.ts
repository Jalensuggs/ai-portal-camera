import type { Point } from '../geometry/Point'
import type { Quadrilateral } from '../geometry/Quadrilateral'

export function ema(current: number, previous: number, alpha: number) {
  return current * alpha + previous * (1 - alpha)
}

class LowPassFilter {
  private value: number | null = null

  filter(value: number, alpha: number) {
    this.value = this.value === null ? value : ema(value, this.value, alpha)
    return this.value
  }
}

export class OneEuroFilter {
  private readonly valueFilter = new LowPassFilter()
  private readonly derivativeFilter = new LowPassFilter()
  private previousRaw: number | null = null
  private previousTimestamp: number | null = null

  constructor(
    private readonly minCutoff = 1,
    private readonly beta = 0,
    private readonly derivativeCutoff = 1,
  ) {}

  filter(value: number, timestampMs: number) {
    if (this.previousTimestamp === null || this.previousRaw === null) {
      this.previousTimestamp = timestampMs
      this.previousRaw = value
      return this.valueFilter.filter(value, 1)
    }
    const dt = Math.max((timestampMs - this.previousTimestamp) / 1000, 1 / 240)
    const derivative = (value - this.previousRaw) / dt
    const filteredDerivative = this.derivativeFilter.filter(derivative, this.alpha(this.derivativeCutoff, dt))
    const cutoff = this.minCutoff + this.beta * Math.abs(filteredDerivative)
    const result = this.valueFilter.filter(value, this.alpha(cutoff, dt))
    this.previousTimestamp = timestampMs
    this.previousRaw = value
    return result
  }

  private alpha(cutoff: number, dt: number) {
    const tau = 1 / (2 * Math.PI * cutoff)
    return 1 / (1 + tau / dt)
  }
}

class PointFilter {
  private readonly x: OneEuroFilter
  private readonly y: OneEuroFilter

  constructor(minCutoff: number, beta: number, derivativeCutoff: number) {
    this.x = new OneEuroFilter(minCutoff, beta, derivativeCutoff)
    this.y = new OneEuroFilter(minCutoff, beta, derivativeCutoff)
  }

  filter(point: Point, timestamp: number): Point {
    return { x: this.x.filter(point.x, timestamp), y: this.y.filter(point.y, timestamp) }
  }
}

export class QuadrilateralSmoother {
  private readonly filters: Record<keyof Quadrilateral, PointFilter>

  constructor(minCutoff = 1.4, beta = 0.035, derivativeCutoff = 1) {
    this.filters = {
      topLeft: new PointFilter(minCutoff, beta, derivativeCutoff),
      topRight: new PointFilter(minCutoff, beta, derivativeCutoff),
      bottomRight: new PointFilter(minCutoff, beta, derivativeCutoff),
      bottomLeft: new PointFilter(minCutoff, beta, derivativeCutoff),
    }
  }

  filter(quad: Quadrilateral, timestamp: number): Quadrilateral {
    return {
      topLeft: this.filters.topLeft.filter(quad.topLeft, timestamp),
      topRight: this.filters.topRight.filter(quad.topRight, timestamp),
      bottomRight: this.filters.bottomRight.filter(quad.bottomRight, timestamp),
      bottomLeft: this.filters.bottomLeft.filter(quad.bottomLeft, timestamp),
    }
  }
}
