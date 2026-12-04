import * as THREE from 'three'
import type { CharacterPoseParams, CharacterRig } from './CharacterRig'
import type { KawasakiH2RModel } from '../motorcycle/KawasakiH2R'
import type { BikeState } from '../motorcycle/BikePhysics'

export interface JourneyUpdateContext {
  progress: number
  time: number
  mouthOpen: number
  isSpeaking: boolean
  bike: KawasakiH2RModel
  bikeState: BikeState
  onFootstep?: () => void
}

export class CharacterJourneyController {
  private lastHalfCycle = -1
  private nextBlinkAt = 2.6
  private blinkAmount = 0

  private readonly _pos = new THREE.Vector3()
  private readonly _lhTarget = new THREE.Vector3()
  private readonly _rhTarget = new THREE.Vector3()
  private readonly _lfTarget = new THREE.Vector3()
  private readonly _rfTarget = new THREE.Vector3()
  private readonly _seatWorld = new THREE.Vector3()
  private readonly _helmetRest = new THREE.Vector3()
  private readonly _pose: CharacterPoseParams = {
    worldPosition: new THREE.Vector3(),
    yaw: 0,
    pelvisOffsetY: 0,
    torsoPitch: 0,
    torsoRoll: 0,
    torsoYaw: 0,
    headYaw: 0,
    headPitch: 0,
    time: 0,
    mouthOpen: 0,
    blink: 0,
    walkPhase: 0,
    walkWeight: 0,
    rideWeight: 0,
    helmetMode: 'hidden',
    gestureWeight: 0,
    sitWeight: 0,
  }

  private updateBlink(time: number): number {
    if (time >= this.nextBlinkAt) {
      const elapsed = time - this.nextBlinkAt
      if (elapsed < 0.16) {
        this.blinkAmount = Math.sin((elapsed / 0.16) * Math.PI)
      } else {
        this.blinkAmount = 0
        this.nextBlinkAt = time + 2.8 + (Math.sin(time * 7.3) * 0.5 + 0.5) * 2.1
      }
    }
    return this.blinkAmount
  }

  update(rig: CharacterRig, ctx: JourneyUpdateContext) {
    const p = THREE.MathUtils.clamp(ctx.progress, 0, 1)
    const time = ctx.time
    const blink = this.updateBlink(time)

    // World IK targets from H2R anchors
    ctx.bike.handlebarLeftAnchor.getWorldPosition(this._lhTarget)
    ctx.bike.handlebarRightAnchor.getWorldPosition(this._rhTarget)
    ctx.bike.footpegLeftAnchor.getWorldPosition(this._lfTarget)
    ctx.bike.footpegRightAnchor.getWorldPosition(this._rfTarget)
    ctx.bike.seatAnchor.getWorldPosition(this._seatWorld)
    ctx.bike.helmetRestAnchor.getWorldPosition(this._helmetRest)

    // Default neutral standing/walking values
    let walkWeight = 0
    let walkPhase = 0
    let yaw = 0 // 0 faces +Z (toward opening camera in Scene 01)
    let torsoPitch = 0
    let torsoRoll = 0
    let torsoYaw = 0
    let headYaw = 0
    let headPitch = 0
    let pelvisOffsetY = 0
    let rideWeight = 0
    let sitWeight = 0
    let gestureWeight = ctx.isSpeaking ? 0.8 : 0
    let helmetMode: CharacterPoseParams['helmetMode'] = 'hidden'
    let helmetBlend = 0

    // Segment breakpoints matching the 7 connected scenes:
    // 0.00 - 0.14 : Scene 01 Arrival (brief idle -> walks toward camera speaking English)
    // 0.14 - 0.30 : Scene 02 Luxury Corridor Walk (walks along -Z toward studio/exit)
    // 0.30 - 0.42 : Scene 03 Developer Workspace (enters suite, inspects/works at dual monitors, exits)
    // 0.42 - 0.56 : Scene 04 Driveway Bike Reveal, Helmet Equip & Mount
    // 0.56 - 0.86 : Scene 05 City Circuit Ride & Scene 06 Gallery Perimeter Pass
    // 0.86 - 1.00 : Scene 07 Rooftop Deceleration, Dismount, Helmet Off & Skyline Look

    if (p < 0.14) {
      // SCENE 01: Luxury Arrival
      const local = p / 0.14
      const moveMix = THREE.MathUtils.smoothstep(local, 0.12, 0.96)
      // Stands briefly at z = +2.8 facing +Z camera, then walks forward along -Z after turning naturally
      const turnToCorridor = THREE.MathUtils.smoothstep(local, 0.55, 0.98)
      this._pos.set(
        THREE.MathUtils.lerp(0.25, 0.15, moveMix),
        0,
        THREE.MathUtils.lerp(2.8, -5.5, moveMix)
      )
      yaw = THREE.MathUtils.lerp(0, Math.PI, turnToCorridor)
      // Looks toward camera during arrival & introduction
      headYaw = THREE.MathUtils.lerp(0.04 * Math.sin(time * 0.9), -0.35 * (1 - turnToCorridor), moveMix * 0.4)
      walkWeight = THREE.MathUtils.smoothstep(local, 0.08, 0.25) * 0.92
      walkPhase = moveMix * 16.5
      if (ctx.isSpeaking || local < 0.65) {
        gestureWeight = Math.max(gestureWeight, 0.55 * (1 - turnToCorridor))
      }
    } else if (p < 0.30) {
      // SCENE 02: Walking Through the Luxury Corridor
      const local = (p - 0.14) / 0.16
      this._pos.set(
        THREE.MathUtils.lerp(0.15, 0.35, local),
        0,
        THREE.MathUtils.lerp(-5.5, -34.0, local)
      )
      yaw = Math.PI
      walkWeight = 1
      walkPhase = 16.5 + local * 38.0
      headYaw = Math.sin(local * Math.PI * 2) * 0.14
    } else if (p < 0.42) {
      // SCENE 03: Developer Workspace Suite
      const local = (p - 0.30) / 0.12
      if (local < 0.28) {
        // Walk from corridor into workspace desk chair area
        const t = local / 0.28
        this._pos.set(
          THREE.MathUtils.lerp(0.35, 1.85, t),
          0,
          THREE.MathUtils.lerp(-34.0, -40.9, t)
        )
        yaw = THREE.MathUtils.lerp(Math.PI, Math.PI * 0.9, t)
        walkWeight = 1 - THREE.MathUtils.smoothstep(t, 0.72, 1)
        walkPhase = 54.5 + t * 11.0
      } else if (local < 0.72) {
        // Seated/working at dual-monitor desk & glancing toward camera
        const t = (local - 0.28) / 0.44
        const enterSit = THREE.MathUtils.smoothstep(t, 0, 0.18)
        const exitSit = 1 - THREE.MathUtils.smoothstep(t, 0.82, 1)
        sitWeight = enterSit * exitSit
        this._pos.set(1.85, 0, -41.05)
        yaw = THREE.MathUtils.lerp(Math.PI * 0.9, Math.PI * 0.72, Math.sin(t * Math.PI))
        headYaw = THREE.MathUtils.lerp(0.05, -0.52, Math.sin(t * Math.PI))
        torsoPitch = 0.12 * sitWeight
        walkWeight = 0
      } else {
        // Stand up and walk out toward driveway glass doors
        const t = (local - 0.72) / 0.28
        this._pos.set(
          THREE.MathUtils.lerp(1.85, -0.6, t),
          0,
          THREE.MathUtils.lerp(-41.05, -50.2, t)
        )
        yaw = THREE.MathUtils.lerp(Math.PI * 0.9, Math.PI + 0.18, t)
        walkWeight = THREE.MathUtils.smoothstep(t, 0, 0.25)
        walkPhase = 65.5 + t * 13.0
      }
    } else if (p < 0.56) {
      // SCENE 04: Driveway Walk, Bike Reveal, Helmet Equip & Mounting
      const local = (p - 0.42) / 0.14
      const standNextToBike = new THREE.Vector3(-1.55, 0, -58.1)

      if (local < 0.42) {
        // Walk outside toward parked Kawasaki Ninja H2R
        const t = local / 0.42
        this._pos.set(
          THREE.MathUtils.lerp(-0.6, standNextToBike.x, t),
          0,
          THREE.MathUtils.lerp(-50.2, standNextToBike.z, t)
        )
        yaw = THREE.MathUtils.lerp(Math.PI + 0.18, Math.PI * 0.72, t)
        walkWeight = 1 - THREE.MathUtils.smoothstep(t, 0.78, 1)
        walkPhase = 78.5 + t * 12.5
        helmetMode = 'bike-rest'
      } else if (local < 0.7) {
        // Stop beside bike, pick up helmet and wear it
        const t = (local - 0.42) / 0.28
        this._pos.copy(standNextToBike)
        yaw = THREE.MathUtils.lerp(Math.PI * 0.72, -0.52, THREE.MathUtils.smoothstep(t, 0.55, 1))
        helmetMode = t < 0.88 ? 'right-hand' : 'head'
        helmetBlend = t
      } else {
        // Connected Mounting Sequence: leg swing over tail -> settle into sportbike crouch
        const t = (local - 0.7) / 0.3
        helmetMode = 'head'
        rideWeight = THREE.MathUtils.smoothstep(t, 0.35, 1)
        this._pos.copy(standNextToBike).lerp(this._seatWorld, rideWeight)
        // Subtract pelvis base height when anchoring seatWorld
        this._pos.y = THREE.MathUtils.lerp(0, this._seatWorld.y - 0.75, rideWeight) + Math.sin(t * Math.PI) * 0.16
        yaw = lerpAngle(Math.PI * 0.72, ctx.bikeState.yaw, rideWeight)
        torsoPitch = THREE.MathUtils.lerp(0.08, 0.52, rideWeight)
        pelvisOffsetY = -0.05 * rideWeight
      }
    } else if (p < 0.86) {
      // SCENE 05 & 06: Riding Kawasaki Ninja H2R through City Circuit & Gallery Perimeter
      helmetMode = 'head'
      rideWeight = 1
      this._pos.copy(this._seatWorld)
      this._pos.y = this._seatWorld.y - 0.75
      yaw = ctx.bikeState.yaw
      torsoPitch = 0.54 + ctx.bikeState.speedNorm * 0.16
      torsoRoll = ctx.bikeState.lean * 1.15
      headYaw = -ctx.bikeState.steer * 0.7
      headPitch = -0.22
    } else {
      // SCENE 07: Rooftop Deceleration, Dismount, Helmet Off & Skyline Look
      const local = (p - 0.86) / 0.14
      const stopStandPos = new THREE.Vector3(1.15, 0, -288.2)
      const lookoutPos = new THREE.Vector3(-0.35, 0, -293.8)

      if (local < 0.28) {
        // Decelerate to rooftop stop
        helmetMode = 'head'
        rideWeight = 1
        this._pos.copy(this._seatWorld)
        this._pos.y = this._seatWorld.y - 0.75
        yaw = ctx.bikeState.yaw
        torsoPitch = 0.45
        torsoRoll = ctx.bikeState.lean
      } else if (local < 0.56) {
        // Dismount & remove helmet
        const t = (local - 0.28) / 0.28
        rideWeight = 1 - THREE.MathUtils.smoothstep(t, 0, 0.55)
        this._pos.copy(this._seatWorld).lerp(stopStandPos, 1 - rideWeight)
        this._pos.y = THREE.MathUtils.lerp(0, this._seatWorld.y - 0.75, rideWeight) + Math.sin((1 - rideWeight) * Math.PI) * 0.12
        yaw = lerpAngle(ctx.bikeState.yaw, Math.PI, 1 - rideWeight)
        torsoPitch = 0.45 * rideWeight
        if (t < 0.55) {
          helmetMode = 'head'
        } else if (t < 0.92) {
          helmetMode = 'right-hand'
          helmetBlend = 1 - (t - 0.55) / 0.37
        } else {
          helmetMode = 'bike-rest'
        }
      } else {
        // Walk toward rooftop balustrade overlooking skyline, then turn back toward camera
        const t = (local - 0.56) / 0.44
        helmetMode = 'bike-rest'
        const walkDone = THREE.MathUtils.smoothstep(t, 0, 0.65)
        const turnBack = THREE.MathUtils.smoothstep(t, 0.68, 0.98)
        this._pos.copy(stopStandPos).lerp(lookoutPos, walkDone)
        yaw = lerpAngle(Math.PI, 0.18, turnBack)
        walkWeight = walkDone < 0.98 ? 0.85 : 0
        walkPhase = 91 + walkDone * 9.0
        headYaw = Math.sin(t * Math.PI) * 0.25
      }
    }

    // Trigger subtle marble footstep sound at stance heel-strikes
    if (walkWeight > 0.35 && rideWeight < 0.1) {
      const halfCycle = Math.floor(walkPhase / Math.PI)
      if (halfCycle !== this.lastHalfCycle) {
        this.lastHalfCycle = halfCycle
        ctx.onFootstep?.()
      }
    }

    this._pose.worldPosition.copy(this._pos)
    this._pose.yaw = yaw
    this._pose.pelvisOffsetY = pelvisOffsetY
    this._pose.torsoPitch = torsoPitch
    this._pose.torsoRoll = torsoRoll
    this._pose.torsoYaw = torsoYaw
    this._pose.headYaw = headYaw
    this._pose.headPitch = headPitch
    this._pose.time = time
    this._pose.mouthOpen = ctx.mouthOpen
    this._pose.blink = blink
    this._pose.walkPhase = walkPhase
    this._pose.walkWeight = walkWeight
    this._pose.rideWeight = rideWeight
    this._pose.sitWeight = sitWeight
    this._pose.gestureWeight = gestureWeight
    this._pose.helmetMode = helmetMode
    this._pose.helmetBlend = helmetBlend
    this._pose.helmetRestPos = this._helmetRest
    this._pose.leftHandTarget = this._lhTarget
    this._pose.rightHandTarget = this._rhTarget
    this._pose.leftFootTarget = this._lfTarget
    this._pose.rightFootTarget = this._rfTarget

    rig.applyPose(this._pose)
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a))
  return a + diff * t
}
