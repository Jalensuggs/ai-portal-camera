import { useEffect, useRef, useState, type RefObject } from 'react'
import { CameraController } from '../camera/CameraController'
import type { CameraFacingMode } from '../camera/cameraTypes'
import type { EffectId } from '../effects/effectTypes'
import type { GestureStateSnapshot } from '../tracking/GestureStateMachine'
import { HandTracker } from '../tracking/HandTracker'
import type { TrackedHand } from '../tracking/trackingTypes'
import { FrameLoop, type RuntimeStats } from '../renderer/FrameLoop'
import { WebGLRenderer } from '../renderer/WebGLRenderer'

const INITIAL_GESTURE: GestureStateSnapshot = {
  state: 'IDLE',
  quadrilateral: null,
  opacity: 0,
  stableFrames: 0,
}

export function usePortalRuntime(
  videoRef: RefObject<HTMLVideoElement | null>,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  facingMode: CameraFacingMode,
  effect: EffectId,
) {
  const rendererRef = useRef<WebGLRenderer | null>(null)
  const effectRef = useRef(effect)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [gesture, setGesture] = useState(INITIAL_GESTURE)
  const [hands, setHands] = useState<TrackedHand[]>([])
  const [stats, setStats] = useState<RuntimeStats>({ fps: 0, renderFps: 0, latencyMs: 0 })
  const [rendererInfo, setRendererInfo] = useState({ renderer: '—', resolution: '—' })

  useEffect(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return
    let disposed = false
    let loop: FrameLoop | null = null
    let camera: CameraController | null = new CameraController(video)
    let tracker: HandTracker | null = null
    let renderer: WebGLRenderer | null = null

    setLoading(true)
    setError(null)
    setGesture(INITIAL_GESTURE)
    setHands([])

    void (async () => {
      try {
        await camera!.start(facingMode)
        if (disposed) {
          camera?.stop()
          return
        }
        tracker = new HandTracker()
        await tracker.initialize()
        if (disposed) {
          tracker.close()
          return
        }
        renderer = new WebGLRenderer(canvas)
        renderer.setEffect(effectRef.current)
        rendererRef.current = renderer
        setRendererInfo(renderer.getInfo())
        loop = new FrameLoop(video, tracker, renderer, (nextGesture, nextStats, nextHands) => {
          setGesture(nextGesture)
          setStats({ ...nextStats })
          setHands(nextHands)
          setRendererInfo(renderer?.getInfo() ?? { renderer: '—', resolution: '—' })
        })
        loop.start()
        setLoading(false)
      } catch (cause) {
        if (!disposed) setError(cause instanceof Error ? cause : new Error('启动失败'))
      }
    })()

    return () => {
      disposed = true
      loop?.stop()
      camera?.stop()
      tracker?.close()
      renderer?.dispose()
      camera = null
      tracker = null
      renderer = null
      rendererRef.current = null
    }
  }, [canvasRef, facingMode, videoRef])

  useEffect(() => {
    effectRef.current = effect
    rendererRef.current?.setEffect(effect)
  }, [effect])

  return { loading, error, gesture, hands, stats, rendererInfo }
}
