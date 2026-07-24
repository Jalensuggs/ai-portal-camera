import { useMemo, useState } from 'react'
import { CameraExperience } from './components/CameraExperience'
import { detectCapabilities } from './utils/capabilities'

export function App() {
  const capabilities = useMemo(() => detectCapabilities(), [])
  const [started, setStarted] = useState(false)
  const supported = capabilities.camera && capabilities.webgl2 && capabilities.secureContext

  if (started) return <CameraExperience />

  return (
    <main className="launch-screen">
      <div className="launch-card">
        <p className="eyebrow">REAL-TIME · ON-DEVICE · PRIVATE</p>
        <h1>AI Portal Camera</h1>
        <p>用双手在现实画面中打开一个实时视觉传送门。</p>
        <button disabled={!supported} onClick={() => setStarted(true)}>启动摄像头</button>
        <small>所有处理仅在浏览器内完成，画面不会上传。</small>
        {!supported && <p role="alert">需要 HTTPS、摄像头权限和支持 WebGL2 的现代浏览器。</p>}
      </div>
    </main>
  )
}
