import * as THREE from 'three'
import type { KawasakiH2RModel } from './KawasakiH2R'

export interface BikeState {
  position: THREE.Vector3
  yaw: number
  lean: number
  pitch: number
  steer: number
  speedNorm: number
  wheelAngle: number
}

export class BikeCircuitPath {
  readonly curve: THREE.CatmullRomCurve3
  readonly totalLength: number
  private readonly parkedPos = new THREE.Vector3(-2.3, 0, -58.5)
  private readonly parkedYaw = -0.52

  constructor() {
    // Seamless path: Driveway (-58.5) -> City Circuit S-Curves -> Gallery Perimeter (-255) -> Rooftop Stop (-287)
    const points = [
      new THREE.Vector3(-2.3, 0, -58.5),
      new THREE.Vector3(-0.6, 0, -68),
      new THREE.Vector3(1.8, 0, -90),
      new THREE.Vector3(-2.4, 0, -125),
      new THREE.Vector3(2.8, 0, -168),
      new THREE.Vector3(-1.8, 0, -212),
      new THREE.Vector3(0.4, 0, -246),
      new THREE.Vector3(2.4, 0, -270),
      new THREE.Vector3(2.2, 0, -287.5),
    ]
    this.curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.45)
    this.totalLength = this.curve.getLength()
  }

  private readonly _p = new THREE.Vector3()
  private readonly _t1 = new THREE.Vector3()
  private readonly _t2 = new THREE.Vector3()

  /**
   * Evaluates H2R physical state along normalized ride progress u in [0, 1].
   */
  evaluate(u: number, time: number, out: BikeState) {
    const clamped = THREE.MathUtils.clamp(u, 0, 1)
    // Smooth acceleration out of driveway and gradual braking onto rooftop
    const ramp = 0.11
    const eased =
      clamped < ramp
        ? (clamped * clamped) / (2 * ramp * (1 - ramp))
        : clamped > 1 - ramp
          ? 1 - ((1 - clamped) * (1 - clamped)) / (2 * ramp * (1 - ramp))
          : (clamped - ramp / 2) / (1 - ramp)

    this.curve.getPointAt(eased, this._p)
    const uA = Math.max(0, eased - 0.01)
    const uB = Math.min(1, eased + 0.01)
    this.curve.getTangentAt(eased, this._t1)
    this.curve.getTangentAt(uA, this._t2)
    const tanNext = this.curve.getTangentAt(uB)

    const pathYaw = Math.atan2(this._t1.x, this._t1.z)
    const deltaYaw = Math.atan2(
      Math.sin(Math.atan2(tanNext.x, tanNext.z) - Math.atan2(this._t2.x, this._t2.z)),
      Math.cos(Math.atan2(tanNext.x, tanNext.z) - Math.atan2(this._t2.x, this._t2.z))
    )

    // Speed profile: 0 at start/end, 1 through main highway circuit
    const accelIn = THREE.MathUtils.smoothstep(clamped, 0.01, 0.14)
    const brakeOut = 1 - THREE.MathUtils.smoothstep(clamped, 0.84, 0.99)
    const speedNorm = accelIn * brakeOut

    const blendOutPark = THREE.MathUtils.smoothstep(clamped, 0, 0.05)
    const endParkYaw = -0.38
    const blendToEndPark = THREE.MathUtils.smoothstep(clamped, 0.94, 1)

    out.position.copy(this._p)
    if (clamped <= 0.001) {
      out.position.copy(this.parkedPos)
    }

    const activeYaw = lerpAngle(this.parkedYaw, pathYaw, blendOutPark)
    out.yaw = lerpAngle(activeYaw, endParkYaw, blendToEndPark)

    // Lean into turns proportional to curvature * speed
    const rawLean = THREE.MathUtils.clamp(-deltaYaw * 7.2 * speedNorm, -0.36, 0.36)
    const kickstandLean = (1 - blendOutPark) * 0.075 + blendToEndPark * 0.07
    out.lean = rawLean + kickstandLean

    // Pitch: slight squat under acceleration, dive under braking
    const accelPitch =
      clamped > 0.02 && clamped < 0.16
        ? -0.045 * Math.sin(((clamped - 0.02) / 0.14) * Math.PI)
        : clamped > 0.82 && clamped < 0.98
          ? 0.055 * Math.sin(((clamped - 0.82) / 0.16) * Math.PI)
          : 0
    out.pitch = accelPitch + Math.sin(time * 24) * 0.0025 * speedNorm

    out.steer = THREE.MathUtils.clamp(deltaYaw * 2.2 * speedNorm, -0.22, 0.22)
    out.speedNorm = speedNorm
    out.wheelAngle = (eased * this.totalLength) / 0.315
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a))
  return a + diff * t
}

export function applyBikeState(model: KawasakiH2RModel, state: BikeState, time: number) {
  model.root.position.copy(state.position)
  model.root.position.y += Math.sin(time * 38) * 0.003 * state.speedNorm
  model.root.rotation.set(0, state.yaw, 0)

  model.chassis.rotation.set(state.pitch, 0, state.lean)
  model.steerAssembly.rotation.y = state.steer
  model.frontWheel.rotation.x = state.wheelAngle
  model.rearWheel.rotation.x = state.wheelAngle
  model.root.updateMatrixWorld(true)
}
