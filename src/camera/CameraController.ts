import { createCameraConstraints } from './cameraConstraints'
import { CameraError, type CameraFacingMode } from './cameraTypes'

function mapCameraError(error: unknown): CameraError {
  if (!(error instanceof DOMException)) return new CameraError('unknown', '无法启动摄像头')
  if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
    return new CameraError('permission-denied', '摄像头权限被拒绝，请在浏览器设置中允许访问。', { cause: error })
  }
  if (error.name === 'NotFoundError') return new CameraError('not-found', '没有找到可用摄像头', { cause: error })
  if (error.name === 'NotReadableError') return new CameraError('not-readable', '摄像头正被其他应用占用', { cause: error })
  return new CameraError('unknown', error.message || '无法启动摄像头', { cause: error })
}

export class CameraController {
  private stream: MediaStream | null = null

  constructor(private readonly video: HTMLVideoElement) {
    this.video.muted = true
    this.video.playsInline = true
  }

  async start(facingMode: CameraFacingMode = 'user') {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new CameraError('unsupported', '当前浏览器不支持摄像头访问')
    }
    this.stop()
    try {
      this.stream = await navigator.mediaDevices.getUserMedia(createCameraConstraints(facingMode))
      this.video.srcObject = this.stream
      await this.video.play()
      await this.waitUntilReady()
      return this.stream
    } catch (error) {
      this.stop()
      throw mapCameraError(error)
    }
  }

  stop() {
    const stream = this.stream
    stream?.getTracks().forEach((track) => track.stop())
    this.stream = null
    if (this.video.srcObject === stream) {
      this.video.pause()
      this.video.srcObject = null
    }
  }

  private waitUntilReady() {
    if (this.video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) return Promise.resolve()
    return new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => reject(new Error('等待摄像头画面超时')), 10_000)
      this.video.addEventListener('loadeddata', () => {
        window.clearTimeout(timeout)
        resolve()
      }, { once: true })
    })
  }
}
