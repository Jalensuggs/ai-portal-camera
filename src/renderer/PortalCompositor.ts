import { EFFECT_PRESETS } from '../effects/effectPresets'
import type { EffectId } from '../effects/effectTypes'
import type { Matrix3 } from '../geometry/Homography'
import { toGLMatrix } from '../geometry/Homography'
import edgeShader from '../shaders/portalEdge.frag.glsl?raw'
import utilsShader from '../shaders/common/utils.glsl?raw'
import vertexShader from '../shaders/common/fullscreen.vert.glsl?raw'

const EFFECT_IDS = EFFECT_PRESETS.map((effect) => effect.id)

function compileShader(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('无法创建 WebGL Shader')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) ?? 'Shader 编译失败'
    gl.deleteShader(shader)
    throw new Error(message)
  }
  return shader
}

export function createProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram()
  if (!program) throw new Error('无法创建 WebGL Program')
  const vertexObject = compileShader(gl, gl.VERTEX_SHADER, vertex)
  const fragmentObject = compileShader(gl, gl.FRAGMENT_SHADER, fragment)
  gl.attachShader(program, vertexObject)
  gl.attachShader(program, fragmentObject)
  gl.linkProgram(program)
  gl.deleteShader(vertexObject)
  gl.deleteShader(fragmentObject)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? 'Shader 链接失败')
  }
  return program
}

const effectSwitch = EFFECT_PRESETS.map(
  (_, index) => `${index === 0 ? 'if' : 'else if'} (id == ${index}) return effect${['Pixel', 'Thermal', 'Glitch', 'Comic', 'Liquid', 'Painted'][index]}(uv);`,
).join('\n')

const fragmentShader = `#version 300 es
precision highp float;
uniform sampler2D uCamera;
uniform mat3 uScreenToLocal;
uniform mat3 uLocalToScreen;
uniform vec2 uTexel;
uniform vec2 uResolution;
uniform float uTime;
uniform float uQuality;
uniform float uPortalOpacity;
uniform float uFilterOpacity;
uniform float uTransition;
uniform int uEffect;
uniform int uPreviousEffect;
in vec2 vUv;
out vec4 outColor;
${utilsShader}
vec2 project(mat3 matrix, vec2 point) {
  vec3 projected = matrix * vec3(point, 1.0);
  return projected.xy / projected.z;
}
vec3 samplePortal(vec2 localUv) {
  vec2 displayUv = project(uLocalToScreen, localUv);
  return texture(uCamera, rawCameraUv(displayUv)).rgb;
}
${EFFECT_PRESETS.map((effect) => effect.fragmentShader).join('\n')}
${edgeShader}
vec3 runEffect(int id, vec2 uv) {
  ${effectSwitch}
  return samplePortal(uv);
}
void main() {
  vec2 displayUv = vec2(vUv.x, 1.0 - vUv.y);
  vec3 base = texture(uCamera, rawCameraUv(displayUv)).rgb;
  vec2 localUv = project(uScreenToLocal, displayUv);
  bool inside = all(greaterThanEqual(localUv, vec2(0.0))) && all(lessThanEqual(localUv, vec2(1.0)));
  if (!inside || uPortalOpacity <= 0.001) {
    outColor = vec4(base, 1.0);
    return;
  }
  vec3 previous = runEffect(uPreviousEffect, localUv);
  vec3 current = runEffect(uEffect, localUv);
  vec3 filtered = mix(previous, current, uTransition);
  vec3 color = mix(base, filtered, uFilterOpacity);
  float edge = portalEdge(localUv) * uPortalOpacity;
  color += edge * mix(vec3(0.05, 0.7, 1.0), vec3(0.75, 0.15, 1.0), 0.5 + 0.5 * sin(uTime * 1.7)) * 1.7;
  outColor = vec4(color, 1.0);
}`

export type CompositeFrame = {
  screenToLocal: Matrix3
  localToScreen: Matrix3
  portalOpacity: number
  filterOpacity: number
  effect: EffectId
  previousEffect: EffectId
  transition: number
  quality: number
  time: number
  width: number
  height: number
}

export class PortalCompositor {
  private readonly program: WebGLProgram
  private readonly vao: WebGLVertexArrayObject

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.program = createProgram(gl, vertexShader, fragmentShader)
    const vao = gl.createVertexArray()
    const buffer = gl.createBuffer()
    if (!vao || !buffer) throw new Error('无法创建全屏网格')
    this.vao = vao
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const location = gl.getAttribLocation(this.program, 'aPosition')
    gl.enableVertexAttribArray(location)
    gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 0, 0)
  }

  render(frame: CompositeFrame) {
    const gl = this.gl
    gl.useProgram(this.program)
    gl.bindVertexArray(this.vao)
    gl.uniform1i(gl.getUniformLocation(this.program, 'uCamera'), 0)
    gl.uniformMatrix3fv(gl.getUniformLocation(this.program, 'uScreenToLocal'), false, toGLMatrix(frame.screenToLocal))
    gl.uniformMatrix3fv(gl.getUniformLocation(this.program, 'uLocalToScreen'), false, toGLMatrix(frame.localToScreen))
    gl.uniform2f(gl.getUniformLocation(this.program, 'uTexel'), 1 / frame.width, 1 / frame.height)
    gl.uniform2f(gl.getUniformLocation(this.program, 'uResolution'), frame.width, frame.height)
    gl.uniform1f(gl.getUniformLocation(this.program, 'uTime'), frame.time / 1000)
    gl.uniform1f(gl.getUniformLocation(this.program, 'uQuality'), frame.quality)
    gl.uniform1f(gl.getUniformLocation(this.program, 'uPortalOpacity'), frame.portalOpacity)
    gl.uniform1f(gl.getUniformLocation(this.program, 'uFilterOpacity'), frame.filterOpacity)
    gl.uniform1f(gl.getUniformLocation(this.program, 'uTransition'), frame.transition)
    gl.uniform1i(gl.getUniformLocation(this.program, 'uEffect'), EFFECT_IDS.indexOf(frame.effect))
    gl.uniform1i(gl.getUniformLocation(this.program, 'uPreviousEffect'), EFFECT_IDS.indexOf(frame.previousEffect))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  dispose() {
    this.gl.deleteProgram(this.program)
    this.gl.deleteVertexArray(this.vao)
  }
}
