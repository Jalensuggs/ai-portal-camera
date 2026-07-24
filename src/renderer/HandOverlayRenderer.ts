import type { TrackedHand } from '../tracking/trackingTypes'
import { createProgram } from './PortalCompositor'

const OUTLINE = [0, 1, 2, 3, 4, 8, 12, 16, 20, 19, 18, 17] as const

const vertex = `#version 300 es
in vec2 aPosition;
in vec2 aUv;
out vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`

const fragment = `#version 300 es
precision highp float;
uniform sampler2D uCamera;
in vec2 vUv;
out vec4 outColor;
void main() {
  outColor = vec4(texture(uCamera, vUv).rgb, 0.97);
}`

export class HandOverlayRenderer {
  private readonly program: WebGLProgram
  private readonly vao: WebGLVertexArrayObject
  private readonly buffer: WebGLBuffer
  private readonly vertices = new Float32Array((OUTLINE.length + 2) * 4)

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.program = createProgram(gl, vertex, fragment)
    const vao = gl.createVertexArray()
    const buffer = gl.createBuffer()
    if (!vao || !buffer) throw new Error('无法创建手部遮挡网格')
    this.vao = vao
    this.buffer = buffer
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    const position = gl.getAttribLocation(this.program, 'aPosition')
    const uv = gl.getAttribLocation(this.program, 'aUv')
    gl.enableVertexAttribArray(position)
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 16, 0)
    gl.enableVertexAttribArray(uv)
    gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 16, 8)
  }

  render(hands: TrackedHand[]) {
    const gl = this.gl
    gl.useProgram(this.program)
    gl.uniform1i(gl.getUniformLocation(this.program, 'uCamera'), 0)
    gl.bindVertexArray(this.vao)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    hands.forEach((hand) => {
      const points = OUTLINE.map((index) => hand.landmarks[index]).filter(Boolean)
      if (points.length !== OUTLINE.length) return
      const center = points.reduce((sum, point) => ({ x: sum.x + point.x / points.length, y: sum.y + point.y / points.length }), { x: 0, y: 0 })
      const polygon = [center, ...points, points[0]]
      polygon.forEach((point, index) => {
        const inflation = index === 0 ? 1 : 1.07
        const x = center.x + (point.x - center.x) * inflation
        const y = center.y + (point.y - center.y) * inflation
        const offset = index * 4
        this.vertices[offset] = x * 2 - 1
        this.vertices[offset + 1] = 1 - y * 2
        this.vertices[offset + 2] = 1 - x
        this.vertices[offset + 3] = 1 - y
      })
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer)
      gl.bufferData(gl.ARRAY_BUFFER, this.vertices, gl.DYNAMIC_DRAW)
      gl.drawArrays(gl.TRIANGLE_FAN, 0, polygon.length)
    })
    gl.disable(gl.BLEND)
  }

  dispose() {
    this.gl.deleteProgram(this.program)
    this.gl.deleteVertexArray(this.vao)
    this.gl.deleteBuffer(this.buffer)
  }
}
