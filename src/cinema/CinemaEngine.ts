import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { VoiceAndAudioController, type SpeechSnapshot } from './audio/VoiceAndAudioController'
import { CameraDirector } from './CameraDirector'
import { CharacterJourneyController } from './character/animationController'
import { createCharacterRig } from './character/CharacterRig'
import { createMaterialLibrary, PALETTE } from './materials'
import { applyBikeState, BikeCircuitPath, type BikeState } from './motorcycle/BikePhysics'
import { createKawasakiH2R } from './motorcycle/KawasakiH2R'
import {
  computeEffectiveDpr,
  FrameBudgetWatchdog,
  type QualityMode,
  type QualityProfile,
  resolveQualityProfile,
  stepDownTier,
} from './quality'
import { createWorldEnvironment } from './scenes/WorldEnvironment'

export interface SceneChapterInfo {
  id: string
  label: string
  anchorId: string
  startProgress: number
  endProgress: number
}

export const CINEMA_CHAPTERS: SceneChapterInfo[] = [
  { id: 'arrival', label: '01 · The Luxury Arrival', anchorId: 'home', startProgress: 0, endProgress: 0.14 },
  { id: 'walk', label: '02 · The Corridor Walk', anchorId: 'about', startProgress: 0.14, endProgress: 0.30 },
  { id: 'workspace', label: '03 · The Developer Studio', anchorId: 'skills', startProgress: 0.30, endProgress: 0.42 },
  { id: 'reveal', label: '04 · Kawasaki Ninja H2R', anchorId: 'experience', startProgress: 0.42, endProgress: 0.56 },
  { id: 'ride', label: '05 · Night City Circuit', anchorId: 'circuit', startProgress: 0.56, endProgress: 0.78 },
  { id: 'gallery', label: '06 · Architectural Gallery', anchorId: 'projects', startProgress: 0.78, endProgress: 0.86 },
  { id: 'rooftop', label: '07 · Skyline Rooftop', anchorId: 'contact', startProgress: 0.86, endProgress: 1.0 },
]

export interface CinemaStatus {
  progress: number
  chapter: SceneChapterInfo
  quality: QualityProfile
  autoplay: boolean
  paused: boolean
  speech: SpeechSnapshot
  muted: boolean
  volume: number
}

export interface CinemaEngineOptions {
  canvas: HTMLCanvasElement
  initialQuality?: QualityMode
  onUnavailable: () => void
  onStatusChange?: (status: CinemaStatus) => void
}

export class CinemaEngine {
  private renderer!: THREE.WebGLRenderer
  private scene!: THREE.Scene
  private camera!: THREE.PerspectiveCamera
  private composer: EffectComposer | null = null
  private bloomPass: UnrealBloomPass | null = null
  private keyLight!: THREE.DirectionalLight
  private faceLight!: THREE.PointLight

  private qualityMode: QualityMode
  private quality: QualityProfile
  private materials!: ReturnType<typeof createMaterialLibrary>
  private world!: ReturnType<typeof createWorldEnvironment>
  private character!: ReturnType<typeof createCharacterRig>
  private journey = new CharacterJourneyController()
  private bike!: ReturnType<typeof createKawasakiH2R>
  private bikePath = new BikeCircuitPath()
  private cameraDirector = new CameraDirector()
  private watchdog = new FrameBudgetWatchdog()
  readonly audio: VoiceAndAudioController

  private readonly bikeState: BikeState = {
    position: new THREE.Vector3(),
    yaw: 0,
    lean: 0,
    pitch: 0,
    steer: 0,
    speedNorm: 0,
    wheelAngle: 0,
  }

  private rafId = 0
  private lastFrameMs = 0
  private elapsed = 0
  private scrollTargetProgress = 0
  private currentProgress = 0
  private autoplay = false
  private paused = false
  private disposed = false
  private pointerX = 0
  private pointerY = 0
  private smoothPointerX = 0
  private smoothPointerY = 0
  private lastChapterId = ''
  private lastStatusEmit = 0
  private onUnavailable: () => void
  private onStatusChange?: (status: CinemaStatus) => void

  constructor(options: CinemaEngineOptions) {
    this.qualityMode = options.initialQuality ?? 'auto'
    this.quality = resolveQualityProfile(this.qualityMode)
    this.onUnavailable = options.onUnavailable
    this.onStatusChange = options.onStatusChange
    this.audio = new VoiceAndAudioController(() => this.emitStatus(true))

    try {
      this.initThree(options.canvas)
    } catch {
      this.onUnavailable()
      return
    }

    this.attachEvents(options.canvas)
    this.resize()
    this.emitStatus(true)
    this.startLoop()
  }

  private initThree(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: this.quality.antialias,
      alpha: false,
      powerPreference: 'high-performance',
    })
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.12
    this.renderer.shadowMap.enabled = this.quality.shadows
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(PALETTE.darkNavy)
    this.scene.fog = new THREE.FogExp2(PALETTE.atmosphericIndigo, 0.014)

    this.camera = new THREE.PerspectiveCamera(46, 1, 0.1, 260)

    this.materials = createMaterialLibrary(this.renderer, this.quality.textureSize)
    this.scene.environment = this.materials.envMap

    // Balanced lighting: cool-indigo hemisphere + neutral white key on face/character + subtle lavender rim
    const hemi = new THREE.HemisphereLight(PALETTE.paleLavender, PALETTE.midnightNavy, 0.85)
    this.scene.add(hemi)

    this.keyLight = new THREE.DirectionalLight('#FFFBF4', 1.95)
    this.keyLight.position.set(4, 7, 5)
    this.keyLight.castShadow = this.quality.shadows
    this.keyLight.shadow.mapSize.set(this.quality.shadowMapSize, this.quality.shadowMapSize)
    this.keyLight.shadow.camera.near = 1
    this.keyLight.shadow.camera.far = 36
    const d = 10
    this.keyLight.shadow.camera.left = -d
    this.keyLight.shadow.camera.right = d
    this.keyLight.shadow.camera.top = d
    this.keyLight.shadow.camera.bottom = -d
    this.keyLight.shadow.bias = -0.0005
    this.scene.add(this.keyLight, this.keyLight.target)

    const rimLight = new THREE.DirectionalLight(PALETTE.lavenderGlow, 0.85)
    rimLight.position.set(-5, 4, -6)
    this.scene.add(rimLight)

    // Dedicated neutral white fill light tracking the character's face (Section 8)
    this.faceLight = new THREE.PointLight('#FFFFFF', 2.4, 5.5, 1.8)
    this.scene.add(this.faceLight)

    this.world = createWorldEnvironment(this.scene, this.materials, this.quality)
    this.bike = createKawasakiH2R(this.materials)
    this.scene.add(this.bike.root)

    this.character = createCharacterRig(this.materials, () => {
      if (this.paused && !this.disposed) this.renderFrame(0.016, false)
    })
    this.scene.add(this.character.root)

    this.configureComposer()
  }

  private configureComposer() {
    if (this.composer) {
      this.composer.dispose()
      this.composer = null
      this.bloomPass = null
    }
    if (!this.quality.bloom) return

    const composer = new EffectComposer(this.renderer)
    composer.addPass(new RenderPass(this.scene, this.camera))
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      this.quality.bloomStrength,
      0.55,
      0.86
    )
    composer.addPass(bloom)
    composer.addPass(new OutputPass())
    this.composer = composer
    this.bloomPass = bloom
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault()
    this.stopLoop()
    this.onUnavailable()
  }

  private handleVisibility = () => {
    this.audio.setPaused(this.paused || document.hidden)
    if (document.hidden) {
      this.stopLoop()
    } else if (!this.disposed) {
      this.lastFrameMs = 0
      this.startLoop()
    }
  }

  private handlePointerMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    this.pointerX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1
    this.pointerY = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1)
  }

  private attachEvents(canvas: HTMLCanvasElement) {
    canvas.addEventListener('webglcontextlost', this.handleContextLost)
    document.addEventListener('visibilitychange', this.handleVisibility)
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true })
    window.addEventListener('resize', this.resize)
  }

  resize = () => {
    if (this.disposed) return
    const width = Math.max(1, window.innerWidth)
    const height = Math.max(1, window.innerHeight)
    const dpr = computeEffectiveDpr(this.quality)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(width, height, false)
    if (this.composer && this.bloomPass) {
      this.composer.setPixelRatio(dpr)
      this.composer.setSize(width, height)
      this.bloomPass.setSize(width, height)
    }
    if (this.paused) this.renderFrame(0.016, false)
  }

  setScrollProgress(progress: number) {
    this.scrollTargetProgress = THREE.MathUtils.clamp(progress, 0, 1)
    if (this.autoplay) {
      // Allow manual scrolling to seamlessly take over without jarring jump
      this.autoplay = false
      this.emitStatus(true)
    }
  }

  setAutoplay(enabled: boolean) {
    this.autoplay = enabled
    if (enabled) {
      this.paused = false
      this.audio.setPaused(false)
      this.startLoop()
    }
    this.emitStatus(true)
  }

  setPaused(paused: boolean) {
    this.paused = paused
    this.audio.setPaused(paused || document.hidden)
    if (paused) {
      this.renderFrame(0.016, false)
    } else {
      this.lastFrameMs = 0
      this.startLoop()
    }
    this.emitStatus(true)
  }

  setQualityMode(mode: QualityMode) {
    this.qualityMode = mode
    this.applyQualityProfile(resolveQualityProfile(mode))
  }

  private applyQualityProfile(next: QualityProfile) {
    if (next.tier === this.quality.tier && next.bloom === this.quality.bloom) return
    this.quality = next
    this.renderer.shadowMap.enabled = next.shadows
    this.keyLight.castShadow = next.shadows
    this.configureComposer()
    this.resize()
    this.emitStatus(true)
  }

  replayExperience() {
    this.currentProgress = 0
    this.scrollTargetProgress = 0
    this.cameraDirector.reset()
    this.autoplay = true
    this.paused = false
    this.audio.setPaused(false)
    this.audio.startIntroduction(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    this.emitStatus(true)
  }

  getChapterForProgress(p: number): SceneChapterInfo {
    return (
      CINEMA_CHAPTERS.find(c => p >= c.startProgress && p < c.endProgress) ??
      CINEMA_CHAPTERS[CINEMA_CHAPTERS.length - 1]
    )
  }

  private emitStatus(force = false) {
    if (!this.onStatusChange) return
    const now = performance.now()
    const chapter = this.getChapterForProgress(this.currentProgress)
    if (!force && chapter.id === this.lastChapterId && now - this.lastStatusEmit < 220) {
      return
    }
    this.lastChapterId = chapter.id
    this.lastStatusEmit = now
    this.onStatusChange({
      progress: this.currentProgress,
      chapter,
      quality: this.quality,
      autoplay: this.autoplay,
      paused: this.paused,
      speech: this.audio.getSnapshot(now),
      muted: this.audio.isMuted(),
      volume: this.audio.getVolume(),
    })
  }

  private renderFrame(dt: number, advanceTime: boolean) {
    if (this.disposed) return
    if (advanceTime) {
      this.elapsed += dt
      if (this.autoplay) {
        // ~46s complete guided cinematic journey across all 7 scenes
        this.scrollTargetProgress = Math.min(1, this.scrollTargetProgress + dt / 46)
        if (this.scrollTargetProgress >= 0.999) {
          this.autoplay = false
        }
      }
    }

    this.currentProgress = THREE.MathUtils.damp(
      this.currentProgress,
      this.scrollTargetProgress,
      4.5,
      dt
    )

    // Evaluate Kawasaki Ninja H2R spline progress (0.55 -> 0.89 maps bike path u 0 -> 1)
    const bikePathU = THREE.MathUtils.clamp((this.currentProgress - 0.55) / 0.34, 0, 1)
    this.bikePath.evaluate(bikePathU, this.elapsed, this.bikeState)
    applyBikeState(this.bike, this.bikeState, this.elapsed)

    const speech = this.audio.getSnapshot()
    this.journey.update(this.character, {
      progress: this.currentProgress,
      time: this.elapsed,
      mouthOpen: speech.mouthOpen,
      isSpeaking: speech.speaking,
      bike: this.bike,
      bikeState: this.bikeState,
      onFootstep: () => this.audio.triggerMarbleFootstep(0.72),
    })

    // Keep neutral white key & facial light tracking character cleanly
    const charPos = this.character.root.position
    this.keyLight.position.set(charPos.x + 4, 8, charPos.z + 5)
    this.keyLight.target.position.copy(charPos)
    this.keyLight.target.updateMatrixWorld()

    this.faceLight.position.set(
      this.character.headWorldPos.x + 0.35,
      this.character.headWorldPos.y + 0.18,
      this.character.headWorldPos.z + 1.15
    )

    // Update live architectural & city environmental animation
    this.world.update(this.elapsed, this.bikeState.position.z)

    // Update soundscape wind / indoor ambience mix
    const indoorRatio =
      this.currentProgress < 0.42 || (this.currentProgress > 0.78 && this.currentProgress < 0.86)
        ? 1
        : 0
    this.audio.updateEnvironmentMix(this.bikeState.speedNorm, indoorRatio)

    // Smooth pointer parallax + cinematic camera director
    this.smoothPointerX = THREE.MathUtils.damp(this.smoothPointerX, this.pointerX, 3.2, dt)
    this.smoothPointerY = THREE.MathUtils.damp(this.smoothPointerY, this.pointerY, 3.2, dt)

    this.cameraDirector.update(
      this.camera,
      {
        progress: this.currentProgress,
        elapsed: this.elapsed,
        characterPos: this.character.root.position,
        characterHeadPos: this.character.headWorldPos,
        bikePos: this.bikeState.position,
        bikeYaw: this.bikeState.yaw,
        bikeSpeedNorm: this.bikeState.speedNorm,
        pointerX: this.smoothPointerX,
        pointerY: this.smoothPointerY,
        compact: window.innerWidth <= 768,
      },
      dt
    )

    if (this.composer && this.quality.bloom) {
      this.composer.render()
    } else {
      this.renderer.render(this.scene, this.camera)
    }

    this.emitStatus(false)
  }

  private startLoop() {
    if (this.rafId || this.disposed) return
    const tick = (now: number) => {
      if (this.disposed) return
      const frameMs = this.lastFrameMs ? now - this.lastFrameMs : 16.6
      this.lastFrameMs = now
      const dt = Math.min(0.08, frameMs * 0.001)

      if (!this.paused && !document.hidden) {
        this.renderFrame(dt, true)
        if (this.qualityMode === 'auto') {
          const check = this.watchdog.record(frameMs, now)
          if (check === 'step-down') {
            const nextTier = stepDownTier(this.quality.tier)
            if (nextTier !== this.quality.tier) {
              this.applyQualityProfile(resolveQualityProfile(nextTier))
            }
          }
        }
      }

      if (!this.paused && !document.hidden) {
        this.rafId = requestAnimationFrame(tick)
      } else {
        this.rafId = 0
      }
    }
    this.rafId = requestAnimationFrame(tick)
  }

  private stopLoop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId)
      this.rafId = 0
    }
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.stopLoop()
    window.removeEventListener('pointermove', this.handlePointerMove)
    window.removeEventListener('resize', this.resize)
    document.removeEventListener('visibilitychange', this.handleVisibility)
    this.renderer?.domElement?.removeEventListener('webglcontextlost', this.handleContextLost)

    this.audio.dispose()
    this.character?.dispose()
    this.bike?.dispose()
    this.world?.dispose()
    this.materials?.dispose()
    this.composer?.dispose()
    this.keyLight?.shadow?.dispose()
    this.renderer?.dispose()
  }
}
