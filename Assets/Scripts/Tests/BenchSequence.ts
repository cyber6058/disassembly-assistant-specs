import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {ScenarioConfig} from "Leaf.lspkg/Scenarios/scenario/ScenarioConfig"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {DEFAULT_EVENT_TIMEOUT_MS, findSceneObjectByName, nextFrame, sleep, waitUntil} from "Leaf.lspkg/Utils/common/Utils"

// Read the scene rather than the controller's memory. No direct calls into
// BenchMain, no direct trigger callbacks, no scene mutation by the scenarios.
type Key = "A" | "B" | "C"
const keys: Key[] = ["A","B","C"]
const identity = {A:"Cyan circle", B:"Amber triangle", C:"Violet square"}
const obj = (name:string) => {
  const found = findSceneObjectByName(name)
  if (!found) throw new Error("Missing object "+name)
  return found
}
const bolt = (key: Key) => obj("Screw "+key)
const socket = (key: Key) => obj("Socket "+key)
const cue = (key: Key, atHome = false) => obj(identity[key]+(atHome?" hole":" part"))
const local = (o: SceneObject) => o.getTransform().getLocalPosition()
const world = (o: SceneObject) => o.getTransform().getWorldPosition()
const pad = (x:number,z:number) => new vec3(x,.78,z)
const home = (key: Key) => {
  const p = local(socket(key))
  return pad(p.x,p.z)
}
const near = (a:vec3,b:vec3) => Math.hypot(a.x-b.x,a.z-b.z)<.17
const at = (key:Key,p:vec3) => expect(near(local(bolt(key)),p),"Position of "+key+" at "+p.toString()).toBe(true)
const target = (key:Key) => {
  const control = findInteractableByName("Screw "+key,undefined,true)
  if (!control) throw new Error("No enabled Interactable on screw "+key)
  return control
}
const allBack = () => obj("Completion").enabled
const active = (key:Key) => cue(key).enabled && cue(key,true).enabled
const verifyPair = (due?:Key) => {
  for (const key of keys) {
    expect(cue(key).enabled,key+" part, expected "+due).toBe(key===due)
    expect(cue(key,true).enabled,key+" socket, expected "+due).toBe(key===due)
    if (key===due) {
      expect(near(world(cue(key)),world(bolt(key))),"halo above actual screw").toBe(true)
      expect(near(world(cue(key,true)),world(socket(key))),"origin is fixed").toBe(true)
    }
  }
}

// DefaultLeafInteractor.drag applies displacement per frame. A subclass can
// instead aim the inherited ray at absolute worktop points each frame, so
// these tests have no frame-rate or drag-duration dependency.
class BenchRay extends DefaultLeafInteractor {
  constructor(private readonly pace: number) {
    super("Workbench test ray")
    this.eventTimeoutMs = DEFAULT_EVENT_TIMEOUT_MS
  }

  async aimOnly(key:Key): Promise<void> {
    const prev = local(bolt(key))
    await this.enterHover(target(key))
    await waitUntil(()=>obj("Aim "+key).enabled,1800)
    if (this.pace) print("Bench demo | aim "+key)
    verifyPair()
    at(key,prev)
    if (this.pace) await sleep(this.pace)
    await this.exitHover()
    verifyPair()
    expect(allBack(),"hover is not completion").toBe(false)
  }

  async take(key:Key,destination:vec3,expected:vec3=destination,otherDue?:Key): Promise<void> {
    const seated = near(local(bolt(key)),home(key))
    const plane = obj("Bench").getTransform().getWorldTransform()
    const before = local(bolt(key))
    await this.enterHover(target(key))
    this.startSelecting()
    await waitUntil(()=>local(bolt(key)).y>before.y+.5,2500,()=>"lift "+key)
    if (this.pace) print("Bench demo | lift "+key)
    expect(cue(key).enabled,"immediate identity "+key).toBe(true)
    expect(cue(key,true).enabled,"own origin condition "+key).toBe(seated || !otherDue)
    if (otherDue) expect(active(otherDue),"keep due "+otherDue).toBe(true)
    if (this.pace) await sleep(this.pace)
    const from = this.endPoint
    const to = plane.multiplyPoint(destination)
    const steps = this.pace ? 22 : 6
    for (let i=1;i<=steps;i++) {
      const t = i/steps
      this.endPoint = vec3.lerp(from,to,t*t*(3-2*t))
      await nextFrame()
      expect(cue(key).enabled,"identity retained through drag "+key).toBe(true)
      if(otherDue) expect(active(otherDue),"unchanged prompt through drag").toBe(true)
    }
    await nextFrame()
    await nextFrame()
    if (this.pace) print("Bench demo | aligned "+key)
    if (Math.abs(destination.x)<=18) {
      // Compare the actual rendered halo and the destination along the eye
      // ray. A lifted halo with the correct XZ but wrong parallax must fail.
      const eye = world(obj("Camera Object"))
      const line = world(cue(key)).sub(eye)
      const hit = eye.add(line.uniformScale((to.y-eye.y)/line.y))
      expect(hit.distance(to),"projected drop "+key).toBeLessThan(.17)
    }
    if (this.pace) await sleep(this.pace*.4)
    this.stopSelecting()
    await waitUntil(()=>local(bolt(key)).y<1.6,2200,()=>"release "+key)
    if (this.pace) print("Bench demo | release "+key+" "+(near(destination,expected)?"accepted":"rejected"))
    await this.exitHover()
    at(key,expected)
    if(this.pace) await sleep(this.pace)
  }

  async seat(key: Key,next?: Key): Promise<void> {
    await this.take(key,home(key))
    await waitUntil(()=>!cue(key).enabled && !cue(key,true).enabled,1800,()=>"settle "+key)
    verifyPair(next)
    expect(allBack(),"completion only after last valid return").toBe(!next)
  }
}

const firstB=pad(12.8,-3.7), firstA=pad(3.9,4.8), lastB=pad(13.5,4.4), firstC=pad(5.2,-4.8)

@component
export class BenchSequence extends Scenario {
  async run(config?:ScenarioConfig):Promise<void> {
    const test = config!.getOrThrow("flow")
    const pace = config!.getNumberOrThrow("paceMs")
    await waitUntil(()=>keys.every(k=>!!findInteractableByName("Screw "+k,undefined,true)),6000)
    const ray = new BenchRay(pace)
    // A fresh Preview is a requirement for this suite. Compare the actual
    // seated positions to their independent authored socket references.
    keys.forEach(k=>at(k,home(k)))
    verifyPair()
    expect(allBack(),"no false initial completion").toBe(false)
    if (pace) {
      print("Bench demo | ready")
      await sleep(3400)
    }
    if(test==="5") {
      await ray.take("A",pad(13.8,0))
      verifyPair("A")
      await ray.take("C",pad(4.3,5),undefined,"A")
      verifyPair("C")
      await ray.take("B",pad(4,-5.3),undefined,"C")
      verifyPair("B")
      await ray.seat("B","C")
      await ray.seat("C","A")
      await ray.seat("A")
      return
    }
    if(test==="7") {
      await ray.take("C",home("C"))
      verifyPair()
      expect(allBack(),"cancelled lift").toBe(false)
      await ray.take("B",firstB)
      await ray.take("A",firstB,home("A"),"B")
      verifyPair("B")
      await ray.take("B",pad(26,3),firstB)
      verifyPair("B")
      await ray.take("A",firstA,undefined,"B")
      await ray.take("A",firstB,firstA)
      await ray.take("B",home("B"),firstB,"A")
      verifyPair("A")
      await ray.seat("A","B")
      await ray.take("A",firstC,undefined,"B")
      verifyPair("A")
      await ray.seat("A","B")
      await ray.seat("B")
      await waitUntil(()=>!allBack(),3200,()=>"completion clears")
      verifyPair()
      return
    }

    await ray.aimOnly("C")
    await ray.take("B",firstB)
    verifyPair("B")
    await ray.take("A",firstA,undefined,"B")
    verifyPair("A")
    if (test==="1") return
    await ray.take("B",lastB,undefined,"A")
    verifyPair("A")
    if (test==="6") {
      at("C",home("C"))
      await ray.seat("A","B")
      at("B",lastB)
      await ray.seat("B")
      return
    }

    await ray.take("C",firstC,undefined,"A")
    verifyPair("C")
    const partPos = world(cue("C")), socketPos = world(cue("C",true))
    if(test==="2" || test==="8" || (pace>0 && config!.getOrThrow("walk")==="yes")) {
      // Optional external camera moves via MovePreviewCamera on Preview 1.
      // No camera/anchor rewriting is allowed inside a test.
      const eye = obj("Camera Object")
      const start = world(eye)
      const locked = () => {
        expect(world(cue("C")).distance(partPos),"part world lock").toBeLessThan(.03)
        expect(world(cue("C",true)).distance(socketPos),"socket world lock").toBeLessThan(.03)
        verifyPair("C")
      }
      if(config!.getOrThrow("walk")==="yes") {
        print("Bench camera | step sideways")
        await waitUntil(()=>Math.abs(world(eye).x-start.x)>7,30000,()=>"sideways camera movement")
        locked()
        print("Bench camera | step back")
        await waitUntil(()=>world(eye).distance(start)<1,30000,()=>"return camera")
      }
      if(test==="8") {
        const hint = obj("Edge hint")
        print("Bench camera | look away")
        await waitUntil(()=>hint.enabled,30000,()=>"edge arrow enters")
        await waitUntil(()=>!hint.enabled,3000,()=>"edge arrow clears")
      }
      await nextFrame()
      locked()
      if(test==="2" || test==="8") return
      print("Bench demo | returned to center")
      await sleep(pace)
    }

    await ray.take("A",home("C"),firstA,"C")
    verifyPair("C")
    await ray.take("C",home("B"),firstC)
    verifyPair("C")
    await ray.seat("C","A")
    if (test==="3") return
    at("B",lastB)
    await ray.seat("A","B")
    at("B",lastB)
    await ray.seat("B")
    await waitUntil(()=>!allBack(),3200,()=>"completion clears")
    if(pace) print("Bench demo | cleared")
    keys.forEach(k=>at(k,home(k)))
    verifyPair()
  }
}
