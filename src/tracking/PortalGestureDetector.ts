import { distance } from '../geometry/Point'
import type { Quadrilateral } from '../geometry/Quadrilateral'
import { validateQuadrilateral } from '../geometry/PolygonValidation'
import { PORTAL_CONFIG } from './portalConfig'
import type { TrackedHand } from './trackingTypes'

export type GestureDetection = {
  valid: boolean
  quadrilateral: Quadrilateral | null
  reason?: string
}

export function detectPortalGesture(hands: TrackedHand[]): GestureDetection {
  if (hands.length !== 2) return { valid: false, quadrilateral: null, reason: 'two-hands-required' }
  const [left, right] = [...hands].sort((a, b) => a.palmCenter.x - b.palmCenter.x)
  if (left.confidence < PORTAL_CONFIG.minConfidence || right.confidence < PORTAL_CONFIG.minConfidence) {
    return { valid: false, quadrilateral: null, reason: 'low-confidence' }
  }
  if (distance(left.palmCenter, right.palmCenter) < PORTAL_CONFIG.minPalmDistance) {
    return { valid: false, quadrilateral: null, reason: 'hands-too-close' }
  }

  const leftTips = [left.landmarks[8], left.landmarks[4]].sort((a, b) => a.y - b.y)
  const rightTips = [right.landmarks[8], right.landmarks[4]].sort((a, b) => a.y - b.y)
  if (leftTips.some((point) => !point) || rightTips.some((point) => !point)) {
    return { valid: false, quadrilateral: null, reason: 'missing-landmarks' }
  }
  const quadrilateral: Quadrilateral = {
    topLeft: leftTips[0],
    topRight: rightTips[0],
    bottomRight: rightTips[1],
    bottomLeft: leftTips[1],
  }
  const valid = validateQuadrilateral(quadrilateral, PORTAL_CONFIG)
  return { valid, quadrilateral, reason: valid ? undefined : 'invalid-geometry' }
}
