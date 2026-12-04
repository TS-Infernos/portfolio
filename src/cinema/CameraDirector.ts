import * as THREE from 'three'

export interface CameraInput {
  progress: number
  elapsed: number
  characterPos: THREE.Vector3
  characterHeadPos: THREE.Vector3
  bikePos: THREE.Vector3
  bikeYaw: number
  bikeSpeedNorm: number
  pointerX: number
  pointerY: number
  compact: boolean
}

interface ShotSpec {
  offset: THREE.Vector3
  lookOffset: THREE.Vector3
  fov: number
  anchor: 'character' | 'bike'
}

export class CameraDirector {
  private readonly currentPos = new THREE.Vector3(0.45, 1.55, 6.2)
  private readonly currentLook = new THREE.Vector3(0.25, 1.38, 2.8)
  private currentFov = 46
  private initialized = false

  private readonly _desiredPos = new THREE.Vector3()
  private readonly _desiredLook = new THREE.Vector3()
  private readonly _bikeDir = new THREE.Vector3()
  private readonly _bikeRight = new THREE.Vector3()
  private readonly _tempA = new THREE.Vector3()
  private readonly _tempB = new THREE.Vector3()

  private evaluateShot(input: CameraInput): ShotSpec {
    const p = THREE.MathUtils.clamp(input.progress, 0, 1)
    const compact = input.compact

    // 1. Scene 01 — The Arrival (0.00 - 0.14): Medium-wide tracking backward as character walks forward
    if (p < 0.14) {
      const t = p / 0.14
      return {
        anchor: 'character',
        offset: new THREE.Vector3(
          THREE.MathUtils.lerp(compact ? -0.15 : -0.65, -1.05, t),
          THREE.MathUtils.lerp(1.48, 1.56, t),
          THREE.MathUtils.lerp(compact ? 3.55 : 2.95, 3.25, t)
        ),
        lookOffset: new THREE.Vector3(compact ? 0 : -0.35, 1.34, 0),
        fov: compact ? 52 : 44,
      }
    }

    // 2. Scene 02 — The Corridor Walk (0.14 - 0.30): Front -> Front 3/4 -> Side -> Rear 3/4 tracking
    if (p < 0.30) {
      const t = (p - 0.14) / 0.16
      let ox = 0
      let oy = 1.56
      let oz = 3.2
      if (t < 0.34) {
        const s = t / 0.34
        ox = THREE.MathUtils.lerp(-1.05, -2.15, s)
        oz = THREE.MathUtils.lerp(3.25, 2.1, s)
      } else if (t < 0.68) {
        const s = (t - 0.34) / 0.34
        ox = THREE.MathUtils.lerp(-2.15, -2.75, s)
        oy = THREE.MathUtils.lerp(1.56, 1.62, s)
        oz = THREE.MathUtils.lerp(2.1, -0.4, s)
      } else {
        const s = (t - 0.68) / 0.32
        ox = THREE.MathUtils.lerp(-2.75, -1.65, s)
        oy = THREE.MathUtils.lerp(1.62, 1.75, s)
        oz = THREE.MathUtils.lerp(-0.4, -2.95, s)
      }
      return {
        anchor: 'character',
        offset: new THREE.Vector3(compact ? ox * 0.78 : ox, oy, oz),
        lookOffset: new THREE.Vector3(0, 1.28, -0.3),
        fov: compact ? 54 : 46,
      }
    }

    // 3. Scene 03 — The Workspace (0.30 - 0.42): Side-3/4 executive studio shot
    if (p < 0.42) {
      const t = (p - 0.30) / 0.12
      return {
        anchor: 'character',
        offset: new THREE.Vector3(
          THREE.MathUtils.lerp(-1.95, -2.65, Math.sin(t * Math.PI)),
          THREE.MathUtils.lerp(1.58, 1.48, t),
          THREE.MathUtils.lerp(2.45, 2.15, t)
        ),
        lookOffset: new THREE.Vector3(0.42, 1.08, -0.45),
        fov: compact ? 54 : 45,
      }
    }

    // 4. Scene 04 — Driveway Bike Reveal & Mounting (0.42 - 0.56)
    if (p < 0.56) {
      const t = (p - 0.42) / 0.14
      if (t < 0.35) {
        // Approaching H2R: wide reveal
        const s = t / 0.35
        return {
          anchor: 'bike',
          offset: new THREE.Vector3(
            THREE.MathUtils.lerp(2.6, 1.9, s),
            THREE.MathUtils.lerp(1.52, 0.92, s),
            THREE.MathUtils.lerp(3.1, 2.15, s)
          ),
          lookOffset: new THREE.Vector3(0.1, 0.72, 0.15),
          fov: compact ? 50 : 42,
        }
      }
      if (t < 0.65) {
        // Automotive commercial close-up sweep across front aero winglets, trellis frame, brake discs & exhaust
        const s = (t - 0.35) / 0.3
        return {
          anchor: 'bike',
          offset: new THREE.Vector3(
            THREE.MathUtils.lerp(1.85, -1.95, s),
            THREE.MathUtils.lerp(0.84, 0.96, s),
            THREE.MathUtils.lerp(1.85, -1.65, s)
          ),
          lookOffset: new THREE.Vector3(0, 0.74, 0.12),
          fov: compact ? 44 : 36,
        }
      }
      // Smooth mounting shot
      const s = (t - 0.65) / 0.35
      return {
        anchor: 'bike',
        offset: new THREE.Vector3(
          THREE.MathUtils.lerp(-1.95, -2.5, s),
          THREE.MathUtils.lerp(1.05, 1.45, s),
          THREE.MathUtils.lerp(-1.5, -2.6, s)
        ),
        lookOffset: new THREE.Vector3(0, 0.95, 0.2),
        fov: compact ? 52 : 45,
      }
    }

    // 5. Scene 05 — Live Cinematic City Ride (0.56 - 0.78)
    if (p < 0.78) {
      const t = (p - 0.56) / 0.22
      // Multi-shot automotive commercial sequence along bike local axes:
      // 0.00-0.25: Rear 3/4 launch
      // 0.25-0.50: Low front 3/4 tracking shot
      // 0.50-0.75: Parallel side tracking shot (high parallax)
      // 0.75-1.00: Elevated wide establishing viaduct shot
      if (t < 0.25) {
        const s = t / 0.25
        return {
          anchor: 'bike',
          offset: new THREE.Vector3(
            THREE.MathUtils.lerp(-2.35, -1.65, s),
            THREE.MathUtils.lerp(1.38, 1.15, s),
            THREE.MathUtils.lerp(-3.2, -3.6, s)
          ),
          lookOffset: new THREE.Vector3(0, 0.85, 1.2),
          fov: compact ? 54 : 47,
        }
      }
      if (t < 0.52) {
        const s = (t - 0.25) / 0.27
        return {
          anchor: 'bike',
          offset: new THREE.Vector3(
            THREE.MathUtils.lerp(2.45, 1.85, s),
            THREE.MathUtils.lerp(0.88, 1.04, s),
            THREE.MathUtils.lerp(3.6, 3.2, s)
          ),
          lookOffset: new THREE.Vector3(0, 0.82, 0.1),
          fov: compact ? 50 : 44,
        }
      }
      if (t < 0.78) {
        const s = (t - 0.52) / 0.26
        return {
          anchor: 'bike',
          offset: new THREE.Vector3(
            THREE.MathUtils.lerp(-3.4, -3.1, s),
            THREE.MathUtils.lerp(1.12, 1.35, s),
            THREE.MathUtils.lerp(0.8, -1.6, s)
          ),
          lookOffset: new THREE.Vector3(0, 0.86, 0.4),
          fov: compact ? 52 : 45,
        }
      }
      const s = (t - 0.78) / 0.22
      return {
        anchor: 'bike',
        offset: new THREE.Vector3(
          THREE.MathUtils.lerp(-2.8, 2.2, s),
          THREE.MathUtils.lerp(2.25, 2.6, s),
          THREE.MathUtils.lerp(-4.2, -4.6, s)
        ),
        lookOffset: new THREE.Vector3(0, 0.9, 2.4),
        fov: compact ? 56 : 50,
      }
    }

    // 6. Scene 06 — Luxury Architectural Gallery Pass (0.78 - 0.86)
    if (p < 0.86) {
      const t = (p - 0.78) / 0.08
      return {
        anchor: 'bike',
        offset: new THREE.Vector3(
          THREE.MathUtils.lerp(2.75, 2.1, t),
          THREE.MathUtils.lerp(1.52, 1.35, t),
          THREE.MathUtils.lerp(-2.8, 2.4, t)
        ),
        lookOffset: new THREE.Vector3(-0.7, 1.15, 0.2),
        fov: compact ? 54 : 46,
      }
    }

    // 7. Scene 07 — Final Rooftop Skyline Destination (0.86 - 1.00)
    const t = (p - 0.86) / 0.14
    if (t < 0.45) {
      const s = t / 0.45
      return {
        anchor: 'character',
        offset: new THREE.Vector3(
          THREE.MathUtils.lerp(-2.5, -1.85, s),
          THREE.MathUtils.lerp(1.48, 1.55, s),
          THREE.MathUtils.lerp(2.9, 3.2, s)
        ),
        lookOffset: new THREE.Vector3(0.45, 1.15, -0.4),
        fov: compact ? 54 : 46,
      }
    }
    const s = (t - 0.45) / 0.55
    return {
      anchor: 'character',
      offset: new THREE.Vector3(
        THREE.MathUtils.lerp(-1.85, -1.45, s),
        THREE.MathUtils.lerp(1.55, 1.72, s),
        THREE.MathUtils.lerp(3.2, 4.15, s)
      ),
      lookOffset: new THREE.Vector3(0.65, 1.08, -1.2),
      fov: compact ? 56 : 47,
    }
  }

  update(camera: THREE.PerspectiveCamera, input: CameraInput, dt: number) {
    const spec = this.evaluateShot(input)

    if (spec.anchor === 'bike') {
      // Transform local bike-relative offset using bike yaw
      const sinY = Math.sin(input.bikeYaw)
      const cosY = Math.cos(input.bikeYaw)
      this._bikeDir.set(sinY, 0, cosY)
      this._bikeRight.set(cosY, 0, -sinY)

      this._tempA
        .copy(input.bikePos)
        .addScaledVector(this._bikeRight, spec.offset.x)
        .addScaledVector(this._bikeDir, spec.offset.z)
      this._tempA.y += spec.offset.y

      this._tempB
        .copy(input.bikePos)
        .addScaledVector(this._bikeRight, spec.lookOffset.x)
        .addScaledVector(this._bikeDir, spec.lookOffset.z)
      this._tempB.y += spec.lookOffset.y

      this._desiredPos.copy(this._tempA)
      this._desiredLook.copy(this._tempB)
    } else {
      this._desiredPos.copy(input.characterPos).add(spec.offset)
      this._desiredLook.copy(input.characterPos).add(spec.lookOffset)
    }

    // Gentle damped pointer parallax (scaled down during fast riding)
    const parallaxScale = 1 - input.bikeSpeedNorm * 0.72
    this._desiredPos.x += input.pointerX * 0.34 * parallaxScale
    this._desiredPos.y += input.pointerY * 0.16 * parallaxScale

    if (!this.initialized) {
      this.currentPos.copy(this._desiredPos)
      this.currentLook.copy(this._desiredLook)
      this.currentFov = spec.fov
      this.initialized = true
    } else {
      // Smooth camera inertia (critically damped feel)
      const lambdaPos = input.bikeSpeedNorm > 0.2 ? 5.8 : 4.2
      const lambdaLook = 6.2
      this.currentPos.x = THREE.MathUtils.damp(this.currentPos.x, this._desiredPos.x, lambdaPos, dt)
      this.currentPos.y = THREE.MathUtils.damp(this.currentPos.y, this._desiredPos.y, lambdaPos, dt)
      this.currentPos.z = THREE.MathUtils.damp(this.currentPos.z, this._desiredPos.z, lambdaPos, dt)

      this.currentLook.x = THREE.MathUtils.damp(this.currentLook.x, this._desiredLook.x, lambdaLook, dt)
      this.currentLook.y = THREE.MathUtils.damp(this.currentLook.y, this._desiredLook.y, lambdaLook, dt)
      this.currentLook.z = THREE.MathUtils.damp(this.currentLook.z, this._desiredLook.z, lambdaLook, dt)

      this.currentFov = THREE.MathUtils.damp(this.currentFov, spec.fov, 4.0, dt)
    }

    camera.position.copy(this.currentPos)
    camera.lookAt(this.currentLook)
    if (Math.abs(camera.fov - this.currentFov) > 0.05) {
      camera.fov = this.currentFov
      camera.updateProjectionMatrix()
    }
  }

  reset() {
    this.initialized = false
  }
}
