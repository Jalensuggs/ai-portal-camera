export type EffectId = 'pixel' | 'thermal' | 'glitch' | 'comic' | 'liquid' | 'painted'

export type EffectDefinition = {
  id: EffectId
  name: string
  fragmentShader: string
  defaultUniforms: Record<string, number | number[]>
  qualityLevel?: 'low' | 'medium' | 'high'
}
