import * as T from 'three'
import type { createActor } from './Actor'
import type { createEnvironment } from './environment'

type Actor = ReturnType<typeof createActor>
type Environment = ReturnType<typeof createEnvironment>
const lift = new T.Vector3()
const seat = new T.Vector3()
const rotation = new T.Quaternion()
const travel = new T.Vector3()
const path = new T.Vector3()
const next = new T.Vector3()
const heading = new T.Vector3()
const openingFacing = new T.Quaternion()
const arrivalKey = Math.PI / 2

export function updateJourney(actor: Actor, { bike, parkedBike }: Environment, position: number,
  seconds: number, gait: number, spacing: number, voice: number) {
  const rollOut = T.MathUtils.smoothstep(position, 3.25, 3.8)
  const arrival = T.MathUtils.smoothstep(position, 5.12, 5.82)
  const progress = T.MathUtils.clamp((position - 3.25) / 2.57, 0, 1)
  // Integrate acceleration, cruise and braking into a single reversible distance curve.
  const ramp = .095
  const route = progress < ramp ? progress ** 2 / (2 * ramp * (1 - ramp))
    : progress > 1 - ramp ? 1 - (1 - progress) ** 2 / (2 * ramp * (1 - ramp))
      : (progress - ramp / 2) / (1 - ramp)
  const mount = T.MathUtils.smoothstep(position, 2.96, 3.25)
  const off = T.MathUtils.smoothstep(position, 5.82, 6)
  const riding = mount * (1 - off)

  function bikePosition(t: number, target: T.Vector3) {
    const curve = T.MathUtils.smoothstep(t, 0, .46)
    const finish = T.MathUtils.smoothstep(t, .64, 1)
    target.set(T.MathUtils.lerp(T.MathUtils.lerp(parkedBike.x, 1.5, curve)
      + Math.sin(t * Math.PI * 2.1) * .38, 3.1, finish),
    parkedBike.y, T.MathUtils.lerp(parkedBike.z, -spacing * 6 - .95, t))
  }
  bikePosition(route, path)
  const t = Math.min(.999, route)
  bikePosition(t, heading)
  bikePosition(t + .001, next)
  travel.subVectors(next, heading).normalize()
  const bikeHeading = Math.atan2(-travel.z, travel.x)
  bike.root.position.copy(path)
  bike.root.position.y += Math.sin(route * 128) * .026 * rollOut * (1 - arrival)
  bike.root.rotation.set(Math.sin(route * Math.PI * 2) * .13 * rollOut * (1 - arrival),
    T.MathUtils.lerp(-.49, bikeHeading, mount) + off * -.28, 0, 'YXZ')
  const distance = parkedBike.z - path.z
  bike.wheels.forEach(({ wheel }, index) => { wheel.rotation.z = -distance / (index === 0 ? .74 : .73) })
  bike.wheels[1].pivot.rotation.y = .13 * Math.sin(route * Math.PI * 2) * rollOut * (1 - arrival)

  const opening = 1 - T.MathUtils.smoothstep(position, .035, .29)
  const openingDistance = Math.min(1.05, seconds * .47) * opening
  const approach = T.MathUtils.smoothstep(position, 2.56, 3.14)
  const x = T.MathUtils.lerp(1.68, parkedBike.x + .57, approach)
  const z = T.MathUtils.lerp(1.2 + opening * .55 - position * spacing + openingDistance, parkedBike.z + .63, approach)
  actor.root.position.set(x, 0, z)
  if (off > 0) actor.root.position.set(path.x + 1.45, 0, path.z + .26)
  const signedFacing = T.MathUtils.lerp(-Math.PI + approach * 1.4, 0, opening)
  openingFacing.setFromAxisAngle(lift.set(0, 1, 0), signedFacing)
  bike.root.updateMatrixWorld()
  seat.set(-.38, .63, 0).applyMatrix4(bike.root.matrixWorld)
  actor.root.position.lerp(seat, riding)
  actor.root.position.y += Math.sin(mount * Math.PI) * .23 * (1 - off)
  rotation.setFromAxisAngle(lift, bike.root.rotation.y + arrivalKey)
  actor.root.quaternion.copy(openingFacing).slerp(rotation, riding)
  actor.root.visible = position < 5.28 || position > 5.76
  actor.pose(position * spacing + openingDistance, Math.max(gait, openingDistance < 1.045 && opening > .9 ? .72 : 0) * (1 - riding),
    riding, seconds, position < 1.5 ? voice : 0, Math.sin((off || mount) * Math.PI))
}
