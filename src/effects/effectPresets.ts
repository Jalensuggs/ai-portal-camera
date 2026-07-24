import comic from '../shaders/comic.frag.glsl?raw'
import glitch from '../shaders/glitch.frag.glsl?raw'
import liquid from '../shaders/liquidPortal.frag.glsl?raw'
import painted from '../shaders/painted.frag.glsl?raw'
import pixel from '../shaders/pixel.frag.glsl?raw'
import thermal from '../shaders/thermal.frag.glsl?raw'
import type { EffectDefinition } from './effectTypes'

export const EFFECT_PRESETS: EffectDefinition[] = [
  { id: 'pixel', name: 'Pixel World', fragmentShader: pixel, defaultUniforms: { quality: 0.8 }, qualityLevel: 'low' },
  { id: 'thermal', name: 'Thermal', fragmentShader: thermal, defaultUniforms: { quality: 1 }, qualityLevel: 'medium' },
  { id: 'glitch', name: 'Cyber Glitch', fragmentShader: glitch, defaultUniforms: { quality: 1 }, qualityLevel: 'medium' },
  { id: 'comic', name: 'Comic', fragmentShader: comic, defaultUniforms: { quality: 0.9 }, qualityLevel: 'medium' },
  { id: 'liquid', name: 'Liquid Portal', fragmentShader: liquid, defaultUniforms: { quality: 1 }, qualityLevel: 'medium' },
  { id: 'painted', name: 'Painted', fragmentShader: painted, defaultUniforms: { quality: 0.65 }, qualityLevel: 'high' },
]
