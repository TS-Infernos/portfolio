export type QualityMode = 'auto' | 'ultra' | 'high' | 'balanced' | 'mobile'
export type ResolvedQuality = Exclude<QualityMode, 'auto'>

export interface QualityProfile {
  tier: ResolvedQuality
  label: string
  maxPixelRatio: number
  shadows: boolean
  shadowMapSize: number
  reflectors: boolean
  reflectorScale: number
  bloom: boolean
  bloomStrength: number
  textureSize: number
  cityTowerCount: number
  particleCount: number
  antialias: boolean
}

const PROFILES: Record<ResolvedQuality, QualityProfile> = {
  ultra: {
    tier: 'ultra',
    label: 'Ultra',
    maxPixelRatio: 2,
    shadows: true,
    shadowMapSize: 2048,
    reflectors: true,
    reflectorScale: 0.6,
    bloom: true,
    bloomStrength: 0.28,
    textureSize: 1024,
    cityTowerCount: 54,
    particleCount: 420,
    antialias: true,
  },
  high: {
    tier: 'high',
    label: 'High',
    maxPixelRatio: 1.5,
    shadows: true,
    shadowMapSize: 1024,
    reflectors: true,
    reflectorScale: 0.42,
    bloom: true,
    bloomStrength: 0.22,
    textureSize: 512,
    cityTowerCount: 42,
    particleCount: 280,
    antialias: true,
  },
  balanced: {
    tier: 'balanced',
    label: 'Balanced',
    maxPixelRatio: 1.2,
    shadows: true,
    shadowMapSize: 512,
    reflectors: false,
    reflectorScale: 0.25,
    bloom: false,
    bloomStrength: 0,
    textureSize: 512,
    cityTowerCount: 28,
    particleCount: 140,
    antialias: true,
  },
  mobile: {
    tier: 'mobile',
    label: 'Mobile',
    maxPixelRatio: 1,
    shadows: false,
    shadowMapSize: 256,
    reflectors: false,
    reflectorScale: 0.2,
    bloom: false,
    bloomStrength: 0,
    textureSize: 256,
    cityTowerCount: 20,
    particleCount: 70,
    antialias: false,
  },
}

export function detectHardwareTier(): ResolvedQuality {
  if (typeof window === 'undefined') return 'balanced'
  const mobileWidth = window.matchMedia('(max-width: 768px)').matches
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
  const cores = navigator.hardwareConcurrency ?? 8

  if (mobileWidth || coarsePointer || memory <= 3 || cores <= 2) return 'mobile'
  if (memory >= 8 && cores >= 8 && window.devicePixelRatio >= 1.5 && window.innerWidth >= 1440) {
    return 'high'
  }
  if (memory <= 4 || cores <= 4) return 'balanced'
  return 'high'
}

export function resolveQualityProfile(mode: QualityMode): QualityProfile {
  const tier = mode === 'auto' ? detectHardwareTier() : mode
  return PROFILES[tier]
}

export function stepDownTier(tier: ResolvedQuality): ResolvedQuality {
  if (tier === 'ultra') return 'high'
  if (tier === 'high') return 'balanced'
  if (tier === 'balanced') return 'mobile'
  return 'mobile'
}

export function computeEffectiveDpr(profile: QualityProfile): number {
  const nativeDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
  return Math.min(nativeDpr, profile.maxPixelRatio)
}

export class FrameBudgetWatchdog {
  private samples: number[] = []
  private readonly maxSamples = 45
  private cooldownUntil = 0

  record(frameMs: number, now: number): 'ok' | 'step-down' {
    if (frameMs > 180) return 'ok'
    this.samples.push(frameMs)
    if (this.samples.length > this.maxSamples) this.samples.shift()
    if (this.samples.length < this.maxSamples || now < this.cooldownUntil) return 'ok'

    const avg = this.samples.reduce((sum, v) => sum + v, 0) / this.samples.length
    if (avg > 38) {
      this.samples = []
      this.cooldownUntil = now + 5000
      return 'step-down'
    }
    return 'ok'
  }

  reset() {
    this.samples = []
    this.cooldownUntil = 0
  }
}
