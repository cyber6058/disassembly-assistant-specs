import {Interactable} from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable"
import {Interactor} from "InteractionKit.lspkg/Core/Interactor/Interactor"
import {BenchState, Spot, distance} from "./BenchState"
import {carryAt, haloRise, landing, liftY, socketY} from "./BenchProjection"
import {arrowMesh, cueMesh, draw, footprintMesh, matMesh, names, plateMesh, railMesh, screwMesh, socketMesh} from "./BenchGeometry"

type Station = {
  bolt: SceneObject
  halo: SceneObject
  home: SceneObject
  hover: SceneObject
  contact: SceneObject
}

function child(node: SceneObject, name: string): SceneObject {
  for(let i=0;i<node.getChildrenCount();++i) {
    const c = node.getChild(i)
    if(c.name===name) return c
  }
  throw new Error("Missing bench anchor " + name)
}

const pos = (p:Spot,y:number) => new vec3(p.x,y,p.z)
const REST_PLANE = 1.03

@component
export class BenchMain extends BaseScriptComponent {
  @input material: Material
  @input eye: SceneObject
  @input snapRadius: number = 2.85
  @input debugColliders: boolean = false

  private cam: Camera
  private memory: BenchState
  private stations: Station[] = []
  private levels: RenderMesh[][] = []
  private arrow: SceneObject
  private done: SceneObject
  private owner: Interactor | null = null
  private start: Spot | null = null
  private pointer: Spot | null = null
  private moved = false
  private finishedAt = -10
  private fadedId = -1
  private fadeAt = -10
  private hiddenKey = ""
  private hintAt = -10

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.buildScene())
  }

  private buildScene(): void {
    const root = this.sceneObject
    this.cam = this.eye.getComponent("Component.Camera")
    // Sample horizontal heading once. Looking down does not tilt the worktop.
    const eye = this.eye.getTransform()
    const back = eye.getWorldRotation().multiplyVec3(new vec3(0,0,1))
    const yaw = quat.angleAxis(Math.atan2(back.x,back.z),vec3.up())
    const tr = root.getTransform()
    const offset = tr.getLocalPosition()
    tr.setWorldPosition(eye.getWorldPosition().add(yaw.multiplyVec3(offset)))
    tr.setWorldRotation(yaw)
    const plate = child(root,"Plate")
    const holes = ["A","B","C"].map(key => child(root,"Socket "+key))
    this.memory = new BenchState(holes.map(h => {
      const p = h.getTransform().getLocalPosition()
      return {x:p.x,z:p.z}
    }),this.snapRadius)
    draw(root,"Bench and mat",matMesh(),this.material,vec3.zero())
    const pivot = plate.getTransform().getLocalPosition()
    const bores = this.memory.holes.map(p=>({x:p.x-pivot.x,z:p.z-pivot.z}))
    draw(plate,"Machined plate",plateMesh(bores),this.material,vec3.zero())
    draw(child(root,"Simulation"),"Rear rail",railMesh(),this.material,new vec3(0,0,-.1))
    this.done = child(root,"Completion")
    this.done.enabled = false
    this.arrow = draw(root,"Edge hint",arrowMesh(),this.material,vec3.zero())
    this.arrow.enabled = false

    const screw = screwMesh(), socket = socketMesh(), aim = cueMesh(3,2), shade = footprintMesh()
    holes.forEach((h,id) => {
      this.levels.push([1,2,3].map(level => cueMesh(id,level)))
      const bolt = child(root,"Screw "+"ABC"[id])
      bolt.getTransform().setLocalPosition(pos(this.memory.holes[id],REST_PLANE))
      draw(h,"Socket liner",socket,this.material,vec3.zero())
      const body = draw(bolt,"Slotted head "+"ABC"[id],screw,this.material,vec3.zero())
      body.getTransform().setLocalRotation(quat.angleAxis(.65,vec3.up()))
      const contact = draw(bolt,"Tip shadow",shade,this.material,new vec3(0,-1.332,0))
      contact.enabled = false
      const halo = draw(bolt,names[id]+" part",this.levels[id][2],this.material,new vec3(0,haloRise,0))
      const home = draw(h,names[id]+" hole",this.levels[id][2],this.material,new vec3(0,socketY,0))
      const hover = draw(bolt,"Aim "+"ABC"[id],aim,this.material,new vec3(0,.45,0))
      halo.enabled = home.enabled = hover.enabled = false
      this.stations.push({bolt,halo,home,hover,contact})
      this.connect(id,bolt)
    })
    this.createEvent("LateUpdateEvent").bind(() => this.tick())
    print("Workbench ready | 3 parts | World tracking")
  }

  private connect(id: number, obj: SceneObject): void {
    const collider = obj.createComponent("Physics.ColliderComponent")
    const disc = Shape.createCylinderShape()
    disc.radius = 2.5
    disc.length = .42
    disc.axis = Axis.Y
    collider.shape = disc
    collider.debugDrawEnabled = this.debugColliders
    const pick = obj.createComponent(Interactable.getTypeName()) as Interactable
    pick.colliders = [collider]
    pick.targetingMode = 3
    pick.allowMultipleInteractors = false
    pick.keepHoverOnTrigger = true
    pick.enableInstantDrag = true
    pick.onHoverEnter.add(() => {
      if(!this.owner) this.stations[id].hover.enabled = true
    })
    pick.onHoverExit.add(() => this.stations[id].hover.enabled = false)
    pick.onTriggerStart.add(e => this.lift(id,e.interactor))
    pick.onTriggerUpdate.add(e => {
      if(this.owner===e.interactor && this.memory.held===id) this.drag(e.interactor)
    })
    pick.onTriggerEnd.add(e => this.drop(id,e.interactor,false))
    pick.onTriggerEndOutside.add(e => this.drop(id,e.interactor,false))
    pick.onTriggerCanceled.add(e => this.drop(id,e.interactor,true))
  }

  // Intersect the actual input ray with the mat in its local frame. No screen
  // pixel offsets, scripted destinations, environment colliders or touch mocks.
  private aim(ray: Interactor): Spot | null {
    const inv = this.sceneObject.getTransform().getInvertedWorldTransform()
    const origin = ray.startPoint
    if (!origin) return null
    const p = inv.multiplyPoint(origin)
    if (ray.activeTargetingMode===1) {
      const tip = ray.endPoint
      return tip ? inv.multiplyPoint(tip) : p
    }
    if (!ray.direction) return null
    return landing(p,inv.multiplyDirection(ray.direction))
  }

  private lift(id:number, ray:Interactor): void {
    if(this.owner || !this.memory.lift(id)) return
    this.owner = ray
    this.start = this.aim(ray)
    // On a short mouse drag SIK may deliver trigger-start one frame after
    // acquiring the collider. The ray can already be a full target diameter
    // away. Preserve that movement without interpreting a stationary click
    // anywhere on the head as a new placement.
    const rest = this.memory.at(id)
    this.moved = !!this.start && distance(rest,this.start)>5
    this.pointer = this.moved && this.start ? this.start : rest
    this.finishedAt = this.fadeAt = -10
    this.done.enabled = false
    for(const part of this.stations) part.hover.enabled = false
    this.showHeld(this.pointer)
    this.refresh()
  }

  private drag(ray: Interactor): void {
    const point = this.aim(ray)
    if (!point) { this.pointer = null; return }
    if (!this.moved && this.start && distance(this.start,point)<.28) return
    this.moved = true
    this.pointer = point
    this.showHeld(point)
  }

  private showHeld(point:Spot): void {
    // A lost ray cannot fling a screw across the room. Validate the unbounded
    // pointer on release, even though the visual stops at the edge.
    const shown = {x:Math.max(-18,Math.min(18,point.x)),z:Math.max(-10,Math.min(10,point.z))}
    const eye = this.sceneObject.getTransform().getInvertedWorldTransform()
      .multiplyPoint(this.eye.getTransform().getWorldPosition())
    this.stations[this.memory.held].bolt.getTransform().setLocalPosition(pos(carryAt(eye,shown),liftY))
  }

  private drop(id:number, ray:Interactor, cancelled:boolean): void {
    if(this.owner!==ray || this.memory.held!==id) return
    // A quick drag may end between two trigger updates. Use the release
    // ray for the same plane intersection as the last visible outline.
    if(!cancelled) this.drag(ray)
    this.owner = null
    const result = this.memory.release(!cancelled && this.moved && this.pointer ? this.pointer : undefined)
    const resting = this.memory.at(id)
    this.stations[id].bolt.getTransform().setLocalPosition(pos(resting,this.memory.loose(id)?1.38:REST_PLANE))
    if(result==="seat" || result==="complete") {
      this.fadeAt = getTime()
      this.fadedId = id
      if(result==="complete") { this.finishedAt = this.fadeAt; this.done.enabled = true }
    }
    this.refresh()
  }

  private refresh(): void {
    this.stations.forEach((s,id) => {
      s.contact.enabled = this.memory.loose(id) && this.memory.held!==id
      const set = (obj:SceneObject, socket:boolean) => {
        let level = this.memory.cue(id,socket)
        const age = getTime()-this.fadeAt
        if(id===this.fadedId && age<.27) level = age<.105 ? 2 : 1
        if(level) obj.getComponent("Component.RenderMeshVisual").mesh = this.levels[id][level-1]
        obj.enabled = level>0
      }
      set(s.halo,false)
      set(s.home,true)
    })
  }

  private tick(): void {
    const now = getTime()
    if(this.done.enabled && now-this.finishedAt>2.0) this.done.enabled=false
    if(this.fadedId>=0) {
      if(now-this.fadeAt>=.27) this.fadedId=-1
      this.refresh()
    }
    this.pointToMissingCue(now)
  }

  private pointToMissingCue(now:number): void {
    const held = this.memory.held
    const due = held>=0 && !this.memory.loose(held) ? held : this.memory.due
    const pair = this.stations[due]
    let key = ""
    let dx = 0, dy = 0
    if(pair) {
      const list = [pair.home,pair.halo]
      for (const o of list) {
        const world = o.getTransform().getWorldPosition()
        const local = this.eye.getTransform().getInvertedWorldTransform().multiplyPoint(world)
        const p = this.cam.worldSpaceToScreenSpace(world)
        if(local.z<0 && p.x>.015 && p.x<.985 && p.y>.015 && p.y<.985) continue
        key = o.name
        dx = local.z<0 ? p.x-.5 : (local.x>=0?1:-1)
        dy = local.z<0 ? p.y-.5 : 0
        break
      }
    }
    if(this.hiddenKey!==key) { this.hiddenKey=key; this.hintAt=now }
    this.arrow.enabled = key!=="" && now-this.hintAt<1.75
    if(!this.arrow.enabled) return
    const scale = .435/Math.max(Math.abs(dx),Math.abs(dy),.001)
    const edge = new vec2(.5+dx*scale,.5+dy*scale)
    const rt = this.arrow.getTransform()
    rt.setWorldPosition(this.cam.screenSpaceToWorldSpace(edge,68))
    rt.setWorldRotation(this.eye.getTransform().getWorldRotation()
      .multiply(quat.angleAxis(Math.atan2(-dy,dx),vec3.forward()))
      .multiply(quat.angleAxis(Math.PI/2,vec3.right())))
  }
}
