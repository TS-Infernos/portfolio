export const INTRO_DIALOGUE = [
  "Hello, I'm Tamilselvan.",
  "I'm a Web Developer and an aspiring Full Stack Developer with a passion for building modern digital experiences.",
  "I'm currently pursuing my Master's degree in Computer Science.",
  'I enjoy bringing ideas to life through technology, creative design, and interactive development.',
  "For me, development is more than writing code. It's about creating meaningful experiences that connect creativity with technology.",
  'Welcome to my digital world.',
  "Let's explore what I've been building.",
] as const

export interface SpeechSnapshot {
  speaking: boolean
  activeLineIndex: number
  activeSubtitle: string
  mouthOpen: number
  voiceAvailable: boolean
}

export class VoiceAndAudioController {
  private speech: SpeechSynthesis | undefined =
    typeof window !== 'undefined' && 'speechSynthesis' in window
      ? window.speechSynthesis
      : undefined

  private audioCtx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private windGain: GainNode | null = null
  private windFilter: BiquadFilterNode | null = null
  private ambienceGain: GainNode | null = null

  private muted = false
  private volume = 0.8
  private paused = false
  private speaking = false
  private lineIndex = -1
  private lastBoundaryAt = 0
  private speechStartAt = 0
  private selectedVoice: SpeechSynthesisVoice | null = null
  private voiceAvailable = true
  private onStateChange?: () => void
  private runToken = 0

  constructor(onStateChange?: () => void) {
    this.onStateChange = onStateChange
    this.refreshVoice()
    this.speech?.addEventListener?.('voiceschanged', this.refreshVoice)
  }

  private refreshVoice = () => {
    if (!this.speech) {
      this.voiceAvailable = false
      return
    }
    const voices = this.speech.getVoices()
    if (voices.length === 0) return

    const preferredMaleKeywords = ['male', 'david', 'mark', 'george', 'daniel', 'rishi', 'prabhat', 'google uk english male']
    const isMaleCandidate = (v: SpeechSynthesisVoice) =>
      preferredMaleKeywords.some(k => v.name.toLowerCase().includes(k))

    this.selectedVoice =
      voices.find(v => v.lang.toLowerCase() === 'en-in' && isMaleCandidate(v)) ??
      voices.find(v => v.lang.startsWith('en') && isMaleCandidate(v)) ??
      voices.find(v => v.localService && v.lang.toLowerCase() === 'en-in') ??
      voices.find(v => v.localService && v.lang.startsWith('en')) ??
      voices.find(v => v.lang.startsWith('en')) ??
      null

    this.voiceAvailable = Boolean(this.selectedVoice || voices.length > 0)
    this.onStateChange?.()
  }

  private ensureAudioGraph() {
    if (this.audioCtx || typeof window === 'undefined') return
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const master = ctx.createGain()
    master.gain.value = this.muted ? 0 : this.volume
    master.connect(ctx.destination)

    // Subtle luxury architectural air ambience (filtered noise + gentle indigo harmonic)
    const bufferSize = ctx.sampleRate * 2
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = noiseBuffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.15
    }
    const noise = ctx.createBufferSource()
    noise.buffer = noiseBuffer
    noise.loop = true

    const ambFilter = ctx.createBiquadFilter()
    ambFilter.type = 'lowpass'
    ambFilter.frequency.value = 180

    const ambGain = ctx.createGain()
    ambGain.gain.value = 0.045
    noise.connect(ambFilter)
    ambFilter.connect(ambGain)
    ambGain.connect(master)
    noise.start()

    // Wind stream for riding speed (separate from engine — never imitates fake H2R engine)
    const windSource = ctx.createBufferSource()
    windSource.buffer = noiseBuffer
    windSource.loop = true

    const windFilter = ctx.createBiquadFilter()
    windFilter.type = 'bandpass'
    windFilter.frequency.value = 320
    windFilter.Q.value = 0.8

    const windGain = ctx.createGain()
    windGain.gain.value = 0
    windSource.connect(windFilter)
    windFilter.connect(windGain)
    windGain.connect(master)
    windSource.start()

    this.audioCtx = ctx
    this.masterGain = master
    this.ambienceGain = ambGain
    this.windFilter = windFilter
    this.windGain = windGain
  }

  unlockAudio() {
    this.ensureAudioGraph()
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume()
    }
  }

  startIntroduction(forceRestart = false) {
    this.unlockAudio()
    if (this.speaking && !forceRestart) return
    if (!this.speech) {
      this.voiceAvailable = false
      this.onStateChange?.()
      return
    }

    this.speech.cancel()
    const token = ++this.runToken
    this.speaking = true
    this.lineIndex = 0
    this.speechStartAt = performance.now()
    this.onStateChange?.()

    const speakLine = (idx: number) => {
      if (token !== this.runToken || !this.speech) return
      if (idx >= INTRO_DIALOGUE.length) {
        this.speaking = false
        this.lineIndex = -1
        this.onStateChange?.()
        return
      }
      this.lineIndex = idx
      this.onStateChange?.()

      const utter = new SpeechSynthesisUtterance(INTRO_DIALOGUE[idx])
      utter.lang = this.selectedVoice?.lang || 'en-IN'
      if (this.selectedVoice) utter.voice = this.selectedVoice
      utter.rate = 0.94
      utter.pitch = 0.96
      utter.volume = this.muted ? 0 : this.volume

      utter.onboundary = () => {
        this.lastBoundaryAt = performance.now()
      }
      utter.onend = () => {
        if (token !== this.runToken) return
        window.setTimeout(() => speakLine(idx + 1), 240)
      }
      utter.onerror = event => {
        if (token !== this.runToken) return
        if (event.error !== 'canceled' && event.error !== 'interrupted') {
          this.voiceAvailable = false
        }
        this.speaking = false
        this.lineIndex = -1
        this.onStateChange?.()
      }

      this.speech.speak(utter)
    }

    speakLine(0)
  }

  stopIntroduction() {
    this.runToken++
    this.speech?.cancel()
    this.speaking = false
    this.lineIndex = -1
    this.onStateChange?.()
  }

  setPaused(paused: boolean) {
    this.paused = paused
    if (this.speech && this.speaking) {
      if (paused || document.hidden) this.speech.pause()
      else this.speech.resume()
    }
    if (this.audioCtx) {
      if (paused || document.hidden) void this.audioCtx.suspend()
      else void this.audioCtx.resume()
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted
    if (this.masterGain && this.audioCtx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.audioCtx.currentTime, 0.05)
    }
    if (muted && this.speaking) {
      this.stopIntroduction()
    }
    this.onStateChange?.()
  }

  setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume))
    if (this.masterGain && this.audioCtx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.audioCtx.currentTime, 0.05)
    }
    this.onStateChange?.()
  }

  triggerMarbleFootstep(intensity = 0.7) {
    if (this.muted || this.paused || !this.audioCtx || !this.masterGain) return
    if (this.audioCtx.state !== 'running') return
    const now = this.audioCtx.currentTime
    const osc = this.audioCtx.createOscillator()
    const gain = this.audioCtx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(115 + Math.random() * 18, now)
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.065)

    gain.gain.setValueAtTime(0.055 * intensity, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.09)
  }

  updateEnvironmentMix(rideSpeedNorm: number, indoorRatio: number) {
    if (!this.audioCtx || this.audioCtx.state !== 'running') return
    const now = this.audioCtx.currentTime
    if (this.windGain && this.windFilter) {
      const targetWind = this.muted || this.paused ? 0 : rideSpeedNorm * 0.12
      this.windGain.gain.setTargetAtTime(targetWind, now, 0.12)
      this.windFilter.frequency.setTargetAtTime(280 + rideSpeedNorm * 950, now, 0.12)
    }
    if (this.ambienceGain) {
      const ambLevel = this.muted || this.paused ? 0 : 0.03 + (1 - indoorRatio) * 0.02
      this.ambienceGain.gain.setTargetAtTime(ambLevel, now, 0.2)
    }
  }

  getSnapshot(now = performance.now()): SpeechSnapshot {
    let mouthOpen = 0
    if (this.speaking && !this.paused && !document.hidden) {
      const sinceBoundary = now - this.lastBoundaryAt
      const boundaryBoost = sinceBoundary < 260 ? 1 - sinceBoundary / 260 : 0.45
      const t = (now - this.speechStartAt) * 0.001
      const syllable =
        Math.max(0, Math.sin(t * 14.5)) * 0.55 +
        Math.max(0, Math.sin(t * 23.2 + 1.1)) * 0.35
      mouthOpen = Math.min(1, syllable * (0.55 + boundaryBoost * 0.55))
    }

    return {
      speaking: this.speaking,
      activeLineIndex: this.lineIndex,
      activeSubtitle: this.lineIndex >= 0 ? INTRO_DIALOGUE[this.lineIndex] : '',
      mouthOpen,
      voiceAvailable: this.voiceAvailable,
    }
  }

  isMuted() {
    return this.muted
  }

  getVolume() {
    return this.volume
  }

  dispose() {
    this.stopIntroduction()
    this.speech?.removeEventListener?.('voiceschanged', this.refreshVoice)
    if (this.audioCtx) {
      void this.audioCtx.close()
      this.audioCtx = null
    }
  }
}
