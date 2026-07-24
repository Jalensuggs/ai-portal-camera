import { useEffect, useRef } from 'react'
import type { TrackedHand } from '../tracking/trackingTypes'

export function DebugOverlay({ hands }: { hands: TrackedHand[] }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(rect.width * ratio)
    canvas.height = Math.round(rect.height * ratio)
    const context = canvas.getContext('2d')
    if (!context) return
    context.scale(ratio, ratio)
    context.clearRect(0, 0, rect.width, rect.height)
    context.fillStyle = '#63f5ff'
    context.strokeStyle = 'rgba(99, 245, 255, .4)'
    context.lineWidth = 1
    hands.forEach((hand) => {
      hand.landmarks.forEach((point) => {
        context.beginPath()
        context.arc(point.x * rect.width, point.y * rect.height, 2.5, 0, Math.PI * 2)
        context.fill()
      })
      context.beginPath()
      hand.landmarks.forEach((point, index) => {
        const x = point.x * rect.width
        const y = point.y * rect.height
        if (index === 0) context.moveTo(x, y)
        else context.lineTo(x, y)
      })
      context.stroke()
    })
  }, [hands])

  return <canvas ref={ref} className="debug-overlay" aria-hidden="true" />
}
