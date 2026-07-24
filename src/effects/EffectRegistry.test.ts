import { describe, expect, it } from 'vitest'
import { EffectRegistry } from './EffectRegistry'

describe('EffectRegistry', () => {
  it('registers six distinct local WebGL effects', () => {
    const registry = new EffectRegistry()
    expect(registry.getAll().map((effect) => effect.id)).toEqual([
      'pixel', 'thermal', 'glitch', 'comic', 'liquid', 'painted',
    ])
    registry.getAll().forEach((effect) => expect(effect.fragmentShader.length).toBeGreaterThan(50))
  })

  it('preserves per-effect parameter changes', () => {
    const registry = new EffectRegistry()
    registry.updateParameters('pixel', { quality: 0.42 })
    expect(registry.getParameters('pixel').quality).toBe(0.42)
    expect(registry.getParameters('comic').quality).not.toBe(0.42)
  })
})
