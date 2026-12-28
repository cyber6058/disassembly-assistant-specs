import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {BenchSequence} from "./BenchSequence"
import {findSceneObjectByName} from "Leaf.lspkg/Utils/common/Utils"

function scenario(id:string,flow:string,paceMs="0"):ScenarioMetadata {
  return {id,typename:BenchSequence.getTypeName(),parameters:{flow,paceMs,walk:"no"}}
}

@component
export class LeafIndex extends BaseScriptComponent {
  // Opt-in measurement only. Emits normalized screen points for the MCP
  // Preview gesture tool. It never moves the camera or any part.
  @input reportPoints: boolean = false

  onAwake(): void {
    if (!this.reportPoints) return
    this.createEvent("OnStartEvent").bind(()=>{
      const cam = findSceneObjectByName("Camera Object")!.getComponent("Component.Camera")
      const bench = findSceneObjectByName("Bench")!.getTransform()
      const bolts = ["A","B","C"].map(k=>findSceneObjectByName("Screw "+k)!.getTransform())
      let previous = "", tick=0
      this.createEvent("LateUpdateEvent").bind(()=>{
        if(++tick%10!==0) return
        const points = [
          ...bolts.map(b=>b.getWorldPosition()),
          ...[[-13,-5],[-4.5,-1.2],[-11,5.5],[4,-5],[13,-4],[8,5],[13,5],[4,4]].map(
            p=>bench.getWorldTransform().multiplyPoint(new vec3(p[0],.78,p[1])))
        ].map(p=>{
          const uv=cam.worldSpaceToScreenSpace(p)
          return [Number(uv.x.toFixed(6)),Number(uv.y.toFixed(6))]
        })
        const line=JSON.stringify(points)
        if(line!==previous) { print("Bench points "+line); previous=line }
      })
    })
  }

  @scenariosIndex
  static readonly scenarios: ScenarioMetadata[] = [
    scenario("bench_01_hover_BA","1"),
    scenario("bench_02_relocate_B_lift_C","2"),
    scenario("bench_03_wrong_part_hole","3"),
    scenario("bench_04_CAB_finish","4"),
    scenario("bench_05_restart_ACB","5"),
    scenario("bench_06_partial_return","6"),
    scenario("bench_07_cancel_reseat_overlap","7"),
    scenario("bench_08_edge_arrow","8"),
    scenario("bench_demo","4","650")
  ]
}
