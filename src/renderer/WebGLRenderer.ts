import { effectRegistry } from '../effects/EffectRegistry'
import type { EffectId } from '../effects/effectTypes'
import { quadHomographies, type Matrix3 } from '../geometry/Homography'
import type { GestureStateSnapshot } from '../tracking/GestureStateMachine'
import type { TrackedHand } from '../tracking/trackingTypes'
import { CameraTexture } from './CameraTexture'
import { Framebuffer } from './Framebuffer'
import { HandOverlayRenderer } from './HandOverlayRenderer'
import { PortalCompositor } from './PortalCompositor'

const IDENTITY: Matrix3 = [1, 0, 0, 0, 1, 0, 0, 0, 1]
const EFFECT_TRANSITION_MS = 220

export class WebGLRenderer {
  private readonly gl: WebGL2RenderingContext
  private readonly cameraTexture: CameraTexture
  private readonly compositor: PortalCompositor
  private readonly handOverlay: HandOverlayRenderer
  private framebuffer: Framebuffer
  private effect: EffectId = 'pixel'
  private previousEffect: EffectId = 'pixel'
  private transitionStarted = 0
  private width = 1
  private height = 1

  constructor(private readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    })
    if (!gl) throw new Error('当前设备不支持 WebGL2')
    this.gl = gl
    this.cameraTexture = new CameraTexture(gl)
    this.compositor = new PortalCompositor(gl)
    this.handOverlay = new HandOverlayRenderer(gl)
    this.framebuffer = new Framebuffer(gl, 1, 1)
  }

  setEffect(effect: EffectId, timestamp = performance.now()) {
    if (effect === this.effect) return
    this.previousEffect = this.effect
    this.effect = effect
    this.transitionStarted = timestamp
  }

  resize(video: HTMLVideoElement) {
    if (!video.videoWidth || !video.videoHeight) return
    const maximumWidth = /Mobi|Android/i.test(navigator.userAgent) ? 960 : 1280
    const scale = Math.min(1, maximumWidth / video.videoWidth)
    const width = Math.max(1, Math.round(video.videoWidth * scale))
    const height = Math.max(1, Math.round(video.videoHeight * scale))
    if (width === this.width && height === this.height) return
    this.width = width
    this.height = height
    this.canvas.width = width
    this.canvas.height = height
    this.framebuffer.dispose()
    this.framebuffer = new Framebuffer(this.gl, width, height)
    this.gl.viewport(0, 0, width, height)
  }

  render(
    video: HTMLVideoElement,
    gesture: GestureStateSnapshot,
    hands: TrackedHand[],
    timestamp: number,
  ) {
    this.resize(video)
    if (!this.cameraTexture.update(video)) return
    const transforms = gesture.quadrilateral ? quadHomographies(gesture.quadrilateral) : null
    const transition = this.transitionStarted
      ? Math.min(1, (timestamp - this.transitionStarted) / EFFECT_TRANSITION_MS)
      : 1
    const quality = Number(effectRegistry.getParameters(this.effect).quality ?? 1)
    const gl = this.gl
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, this.cameraTexture.texture)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer.framebuffer)
    this.compositor.render({
      screenToLocal: transforms?.screenToLocal ?? IDENTITY,
      localToScreen: transforms?.localToScreen ?? IDENTITY,
      portalOpacity: transforms ? gesture.opacity : 0,
      filterOpacity: gesture.state === 'ACTIVE' || gesture.state === 'GRACE_PERIOD' ? gesture.opacity : 0,
      effect: this.effect,
      previousEffect: this.previousEffect,
      transition,
      quality,
      time: timestamp,
      width: this.width,
      height: this.height,
    })
    if (gesture.state !== 'IDLE') this.handOverlay.render(hands)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.framebuffer.framebuffer)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null)
    gl.blitFramebuffer(0, 0, this.width, this.height, 0, 0, this.width, this.height, gl.COLOR_BUFFER_BIT, gl.NEAREST)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  getInfo() {
    return {
      renderer: this.gl.getParameter(this.gl.RENDERER) as string,
      resolution: `${this.width}×${this.height}`,
    }
  }

  dispose() {
    this.cameraTexture.dispose()
    this.compositor.dispose()
    this.handOverlay.dispose()
    this.framebuffer.dispose()
  }
}
