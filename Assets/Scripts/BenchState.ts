// Coordinates are measured on the mat in centimetres. The stack is the only
// source of truth for whether a screw is loose. A lift never edits it.
export type Spot = {x: number, z: number}
export type Outcome = "cancel" | "remove" | "move" | "reject" | "seat" | "complete"

export function distance(a: Spot, b: Spot): number {
  return Math.hypot(a.x - b.x, a.z - b.z)
}

export class BenchState {
  private readonly stack: number[] = []
  private readonly rests: Spot[]
  private grip = -1
  private bright = false

  constructor(readonly holes: Spot[], readonly snapRadius = 2.85) {
    this.rests = holes.slice()
  }

  get held(): number { return this.grip }
  get due(): number { return this.stack.length ? this.stack[this.stack.length - 1] : -1 }
  get count(): number { return this.stack.length }
  get order(): number[] { return this.stack.slice() }
  loose(i: number): boolean { return this.stack.indexOf(i) !== -1 }
  at(i: number): Spot { return this.rests[i] }

  lift(i: number): boolean {
    if (this.grip !== -1 || !this.holes[i]) return false
    this.grip = i
    return true
  }

  // 0 off, 1 dimmed while lifting from the plate, 2 thin, 3 full.
  cue(i: number, socket: boolean): number {
    if (i === this.grip && (!socket || !this.loose(i) || this.due === i)) return 3
    if (this.due !== i) return 0
    if (this.grip !== -1 && !this.loose(this.grip)) return 1
    return this.bright ? 3 : 2
  }

  release(drop?: Spot): Outcome {
    const i = this.grip
    this.grip = -1
    if (i < 0 || !drop) return "cancel"

    if (distance(drop, this.holes[i]) <= this.snapRadius) {
      if (!this.loose(i)) return "cancel"
      if (this.due !== i) return "reject"
      this.stack.pop()
      this.rests[i] = this.holes[i]
      this.bright = this.count > 0
      return this.count === 0 ? "complete" : "seat"
    }

    // Keep a head inside the pad. Reserve a full grab disc per screw, even
    // when an earlier part is lying in a tempting location for the next one.
    if (!(drop.x >= 1.75 && drop.x <= 16.25 && Math.abs(drop.z) <= 8) ||
        this.stack.some(j => j !== i && distance(drop, this.rests[j]) < 5.2)) {
      return "reject"
    }

    this.rests[i] = {x: drop.x, z: drop.z}
    if (this.loose(i)) return "move"
    this.stack.push(i)
    this.bright = this.count === this.holes.length
    return "remove"
  }
}
