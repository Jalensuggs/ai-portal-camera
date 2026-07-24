import { EFFECT_PRESETS } from './effectPresets'
import type { EffectDefinition, EffectId } from './effectTypes'

export class EffectRegistry {
  private readonly effects = new Map<EffectId, EffectDefinition>()
  private readonly parameters = new Map<EffectId, Record<string, number | number[]>>()

  constructor(definitions = EFFECT_PRESETS) {
    definitions.forEach((definition) => this.register(definition))
  }

  register(definition: EffectDefinition) {
    this.effects.set(definition.id, definition)
    this.parameters.set(definition.id, { ...definition.defaultUniforms })
  }

  get(id: EffectId) {
    const effect = this.effects.get(id)
    if (!effect) throw new Error(`Unknown effect: ${id}`)
    return effect
  }

  getAll() {
    return [...this.effects.values()]
  }

  getParameters(id: EffectId) {
    return this.parameters.get(id) ?? {}
  }

  updateParameters(id: EffectId, values: Record<string, number | number[]>) {
    this.parameters.set(id, { ...this.getParameters(id), ...values })
  }
}

export const effectRegistry = new EffectRegistry()
