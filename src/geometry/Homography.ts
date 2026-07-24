import type { Point } from './Point'
import { isSelfIntersecting } from './PolygonValidation'
import type { Quadrilateral } from './Quadrilateral'

export type Matrix3 = [number, number, number, number, number, number, number, number, number]

function solveLinearSystem(matrix: number[][], values: number[]) {
  const size = values.length
  const augmented = matrix.map((row, index) => [...row, values[index]])
  for (let column = 0; column < size; column++) {
    let pivot = column
    for (let row = column + 1; row < size; row++) {
      if (Math.abs(augmented[row][column]) > Math.abs(augmented[pivot][column])) pivot = row
    }
    if (Math.abs(augmented[pivot][column]) < 1e-10) return null
    ;[augmented[column], augmented[pivot]] = [augmented[pivot], augmented[column]]
    const divisor = augmented[column][column]
    for (let cell = column; cell <= size; cell++) augmented[column][cell] /= divisor
    for (let row = 0; row < size; row++) {
      if (row === column) continue
      const factor = augmented[row][column]
      for (let cell = column; cell <= size; cell++) augmented[row][cell] -= factor * augmented[column][cell]
    }
  }
  return augmented.map((row) => row[size])
}

export function computeHomography(source: Point[], destination: Point[]): Matrix3 | null {
  if (source.length !== 4 || destination.length !== 4) return null
  const matrix: number[][] = []
  const values: number[] = []
  for (let index = 0; index < 4; index++) {
    const { x, y } = source[index]
    const { x: u, y: v } = destination[index]
    matrix.push([x, y, 1, 0, 0, 0, -u * x, -u * y])
    values.push(u)
    matrix.push([0, 0, 0, x, y, 1, -v * x, -v * y])
    values.push(v)
  }
  const result = solveLinearSystem(matrix, values)
  return result ? [...result, 1] as Matrix3 : null
}

export function applyHomography(matrix: Matrix3, point: Point): Point | null {
  const denominator = matrix[6] * point.x + matrix[7] * point.y + matrix[8]
  if (Math.abs(denominator) < 1e-10) return null
  return {
    x: (matrix[0] * point.x + matrix[1] * point.y + matrix[2]) / denominator,
    y: (matrix[3] * point.x + matrix[4] * point.y + matrix[5]) / denominator,
  }
}

export function quadHomographies(quad: Quadrilateral) {
  if (isSelfIntersecting(quad)) return null
  const unit = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }]
  const target = [quad.topLeft, quad.topRight, quad.bottomRight, quad.bottomLeft]
  const localToScreen = computeHomography(unit, target)
  const screenToLocal = computeHomography(target, unit)
  return localToScreen && screenToLocal ? { localToScreen, screenToLocal } : null
}

export function toGLMatrix(matrix: Matrix3): Float32Array {
  return new Float32Array([
    matrix[0], matrix[3], matrix[6],
    matrix[1], matrix[4], matrix[7],
    matrix[2], matrix[5], matrix[8],
  ])
}
