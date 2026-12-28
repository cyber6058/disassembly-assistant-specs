// All positions are in centimetres in the workbench's local frame.
export const socketY = .78
export const liftY = 2.45
export const haloRise = .53
type Point = {x:number, y:number, z:number}

// Sight the elevated outline through the intended contact point. The
// stationary socket and the validity test use the same plane even on a lean.
export function carryAt(eye:Point, contact:{x:number,z:number}) {
  const dy = eye.y-socketY
  const ratio = dy>liftY+haloRise-socketY ? (liftY+haloRise-socketY)/dy : 0
  return {x:contact.x+(eye.x-contact.x)*ratio,z:contact.z+(eye.z-contact.z)*ratio}
}

export function landing(origin:Point, direction:Point) {
  if (Math.abs(direction.y)<.001) return null
  const t = (socketY-origin.y)/direction.y
  if(t<0 || t>500) return null
  return {x:origin.x+direction.x*t,z:origin.z+direction.z*t}
}
