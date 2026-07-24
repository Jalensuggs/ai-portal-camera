import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import type { CameraFacingMode } from '../camera/cameraTypes'
import { effectRegistry } from '../effects/EffectRegistry'
import type { EffectId } from '../effects/effectTypes'
import { usePortalRuntime } from '../hooks/usePortalRuntime'
import { GestureControls } from '../tracking/GestureControls'
import { DebugOverlay } from './DebugOverlay'

const EFFECTS = effectRegistry.getAll()

function statusMessage(state: string, handCount: number) {
  if (state === 'ACTIVE') return 'Portal Active'
  if (state === 'GRACE_PERIOD') return '正在恢复手势'
  if (state === 'CANDIDATE') return '保持手势稳定'
  if (handCount === 1) return '未检测到两只手'
  return handCount === 0 ? '请举起双手' : '用拇指和食指围出一个区域'
}

export function CameraExperience() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stageRef = useRef<HTMLElement>(null)
  const [effect, setEffect] = useState<EffectId>('pixel')
  const [facingMode, setFacingMode] = useState<CameraFacingMode>('user')
  const [debug, setDebug] = useState(false)
  const [help, setHelp] = useState(true)
  const [captureProgress, setCaptureProgress] = useState(0)
  const [captureCountdown, setCaptureCountdown] = useState<number | null>(null)
  const gestureControls = useMemo(() => new GestureControls(), [])
  const runtime = usePortalRuntime(videoRef, canvasRef, facingMode, effect)

  const saveScreenshot = useCallback(() => {
    canvasRef.current?.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `ai-portal-${new Date().toISOString().replace(/[:.]/g, '-')}.png`
      link.click()
      URL.revokeObjectURL(url)
    }, 'image/png')
  }, [])

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const result = gestureControls.update(runtime.hands, runtime.gesture, performance.now())
      setCaptureProgress(result.captureProgress)
      setCaptureCountdown(result.captureCountdown)
      if (result.action === 'capture') {
        saveScreenshot()
        return
      }
      if (result.action === 'previous-effect' || result.action === 'next-effect') {
        const direction = result.action === 'previous-effect' ? -1 : 1
        setEffect((current) => {
          const index = EFFECTS.findIndex((item) => item.id === current)
          return EFFECTS[(index + direction + EFFECTS.length) % EFFECTS.length].id
        })
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [gestureControls, runtime.gesture, runtime.hands, saveScreenshot])

  const toggleFullscreen = async () => {
    if (document.fullscreenElement) await document.exitFullscreen()
    else if (stageRef.current?.requestFullscreen) await stageRef.current.requestFullscreen()
  }

  if (runtime.error) {
    return (
      <main className="permission-error">
        <p className="eyebrow">CAMERA UNAVAILABLE</p>
        <h1>无法打开摄像头</h1>
        <p role="alert">{runtime.error.message}</p>
        <ol>
          <li>点击地址栏旁的权限图标并允许摄像头。</li>
          <li>关闭正在占用摄像头的其他应用。</li>
          <li>确认页面通过 HTTPS 或 localhost 打开。</li>
        </ol>
        <button onClick={() => window.location.reload()}>重试</button>
      </main>
    )
  }

  return (
    <main ref={stageRef} className="camera-stage">
      <video ref={videoRef} className="camera-source" playsInline muted />
      <canvas ref={canvasRef} className="portal-canvas" aria-label="实时摄像头传送门画面" />
      {debug && <DebugOverlay hands={runtime.hands} />}

      <header className="top-bar">
        <div>
          <span className="brand-mark" />
          <strong>AI Portal</strong>
        </div>
        <p className={`tracking-status state-${runtime.gesture.state.toLowerCase()}`}>
          {statusMessage(runtime.gesture.state, runtime.hands.length)}
        </p>
        <div className="top-actions">
          {import.meta.env.DEV && (
            <button aria-label="Debug Panel 开关" aria-pressed={debug} onClick={() => setDebug((value) => !value)}>
              DEBUG
            </button>
          )}
          <button aria-label="帮助" onClick={() => setHelp((value) => !value)}>?</button>
        </div>
      </header>

      {runtime.loading && (
        <div className="loading-panel" role="status">
          <span className="loader" />
          <strong>正在初始化本地手部追踪…</strong>
          <small>首次启动需要下载 MediaPipe 模型</small>
        </div>
      )}

      {help && !runtime.loading && (
        <aside className="gesture-help">
          <button aria-label="关闭帮助" onClick={() => setHelp(false)}>×</button>
          <span className="hand-glyph">L</span>
          <div>
            <strong>用双手打开传送门</strong>
            <p>拇指和食指围出四角；左/右手中指轻碰食指切换滤镜，稳定保持 8 秒自动拍照。</p>
          </div>
          <span className="hand-glyph">R</span>
        </aside>
      )}

      {captureCountdown !== null && (
        <div className="gesture-capture" role="status">
          <span style={{ '--capture-progress': `${captureProgress * 360}deg` } as CSSProperties} />
          <strong>{captureCountdown}</strong>
          <small>保持稳定，准备拍照</small>
        </div>
      )}

      <section className="control-dock" aria-label="摄像头控制">
        <div className="effect-strip" aria-label="滤镜选择器">
          {EFFECTS.map((item) => (
            <button
              key={item.id}
              className={effect === item.id ? 'selected' : ''}
              aria-pressed={effect === item.id}
              onClick={() => setEffect(item.id)}
            >
              <span className={`effect-swatch swatch-${item.id}`} />
              {item.name}
            </button>
          ))}
        </div>
        <div className="utility-actions">
          <button aria-label="切换摄像头" onClick={() => setFacingMode((mode) => mode === 'user' ? 'environment' : 'user')}>↻</button>
          <button className="capture-button" aria-label="截图" onClick={saveScreenshot}><span /></button>
          <button aria-label="全屏" onClick={() => void toggleFullscreen()}>⛶</button>
        </div>
      </section>

      {debug && (
        <aside className="debug-panel">
          <strong>RUNTIME</strong>
          <span>Render {runtime.stats.renderFps.toFixed(1)} FPS</span>
          <span>Tracking {runtime.stats.fps.toFixed(1)} FPS</span>
          <span>Latency {runtime.stats.latencyMs.toFixed(1)} ms</span>
          <span>State {runtime.gesture.state}</span>
          <span>Hands {runtime.hands.length}</span>
          <span>{runtime.rendererInfo.resolution}</span>
          <span title={runtime.rendererInfo.renderer}>{runtime.rendererInfo.renderer}</span>
        </aside>
      )}
    </main>
  )
}
