// Horizontal sections are listed clockwise as seen from above, in mat space.
// Stitching successive sections gives a proper solid with a separate bevel.
type V = [number, number, number]
type Loop = V[]
const TAU = Math.PI * 2
const STEEL = 0xb9d1dc
const EDGE = 0xe4f4fa
const RECESS = 0x192d40
const BASE = 0x334c61
export const names = ["Cyan circle", "Amber triangle", "Violet square"]
const palette = [0x09ecff, 0xffb51b, 0xc184ff]

function ring(x: number, y: number, z: number, r: number, sides = 48, offset = 0): Loop {
  const pts: Loop = []
  for (let i = 0; i < sides; i++) {
    const t = offset + TAU * i / sides
    pts.push([x + r * Math.cos(t), y, z + r * Math.sin(t)])
  }
  return pts
}

function rounded(x: number, y: number, z: number, w: number, d: number, r: number): Loop {
  const points: Loop = []
  for (let i = 0; i < 4; ++i) {
    for (let j = 0; j <= 8; ++j) {
      const a = (i + j / 8) * Math.PI / 2
      points.push([x + ((i === 0 || i === 3) ? 1 : -1) * (w/2 - r) + Math.cos(a)*r,
        y, z + (i < 2 ? 1 : -1) * (d/2 - r) + Math.sin(a)*r])
    }
  }
  return points
}

class Surface {
  private verts: number[] = []
  private indices: number[] = []

  private vertex(p: V, color: number, light: number): number {
    const id = this.verts.length / 7
    this.verts.push(p[0], p[1], p[2],
      Math.min(1,(color >> 16)*light/255),
      Math.min(1,((color >> 8) & 255)*light/255),
      Math.min(1,(color & 255)*light/255), 1)
    return id
  }

  // In addition to geometric bevels, bake workshop lighting into the vertices.
  // Highlights sweep across machined edges and the satin faces remain quiet.
  band(a: Loop, b: Loop, color: number, sheen = 0, end = color, closed = true): void {
    const first = this.verts.length / 7
    for (let i = 0; i < a.length; ++i) {
      const angle = TAU * i / a.length
      const light = 1 + sheen * (.42*Math.sin(angle+2.7) + .32*Math.cos(3*angle) + .26*Math.sin(6*angle))
      const u = this.vertex(a[i],color,light)
      const v = this.vertex(b[i],end,light)
      const next = i + 1 < a.length ? u + 2 : first
      if(closed || i+1<a.length) this.indices.push(u,next,next+1, u,next+1,v)
    }
  }

  // Orient a milled sign rail in the XY plane, front face toward the viewer.
  faceForward(): void {
    for(let i=0;i<this.verts.length;i+=7) {
      const y = this.verts[i+1]
      this.verts[i+1] = -this.verts[i+2]
      this.verts[i+2] = y
    }
  }

  face(points: Loop, color: number): void {
    const start = this.verts.length / 7
    points.forEach((p,i) => {
      this.vertex(p,color,1)
      if (i >= 2) this.indices.push(start,start+i,start+i-1)
    })
  }

  slab(x: number,y: number,z: number,w: number,d: number,r: number,h: number,
       bevel: number,color: number,edge: number,wall: number): void {
    const top = rounded(x,y,z,w-2*bevel,d-2*bevel,r-bevel)
    const mid = rounded(x,y-bevel,z,w,d,r)
    const low = rounded(x,y-h,z,w,d,r)
    this.face(top,color)
    this.band(top,mid,edge,.46)
    this.band(mid,low,wall,.32,RECESS)
    this.face(low.reverse(),RECESS)
  }

  build(): RenderMesh {
    const mesh = new MeshBuilder([{name:"position",components:3},{name:"color",components:4}])
    mesh.topology = MeshTopology.Triangles
    mesh.indexType = MeshIndexType.UInt16
    mesh.appendVerticesInterleaved(this.verts)
    mesh.appendIndices(this.indices)
    if (!mesh.isValid()) throw new Error("Invalid workshop profile")
    mesh.updateMesh()
    return mesh.getMesh()
  }
}

export function matMesh(): RenderMesh {
  const m = new Surface()
  m.slab(0,-.32,0,38,22,1.8,1.55,.26,0x718998,STEEL,BASE)
  m.slab(0,0,0,36,20,1.25,.35,.13,0x29455b,0x91afbb,0x1c3048)
  m.slab(8.95,.025,0,16.6,18.4,.95,.06,.02,0x34566b,0x769dad,BASE)
  // Recessed tray, registration ticks and short grooves on the front lip.
  const edge = (inset:number) => rounded(8.95,.036,0,16.22-inset,18-inset,.79-inset/2)
  m.band(edge(.14),edge(0),0x77a2b6)
  for(let i=-7;i<=7;i++) {
    const d = i%5===0 ? .56 : .25
    m.face(rounded(8.95+i,.045,8.87-d/2,.066,d,.03),0x90b3c0)
  }
  for(let x=-6;x<=6;x+=2) {
    for(let z=-6;z<=6;z+=2) m.face(ring(8.95+x,.04,z,.055,8),0x608397)
  }
  for(const x of [-15.2,15.2]) {
    for(let i=-2;i<=2;i++) m.face(rounded(x+i*.47,-.31,10.47,.21,.54,.1),BASE)
  }
  for (const x of [-17.25,17.25]) m.slab(x,.24,-9.8,.95,1.15,.19,.52,.09,STEEL,EDGE,BASE)
  return m.build()
}

export function railMesh(): RenderMesh {
  const m = new Surface()
  m.slab(0,0,0,35.95,3.36,.42,.42,.09,0x20394d,0xacc3c8,BASE)
  for(const x of [-17.12,17.12]) {
    m.face(rounded(x,.025,0,.16,1.55,.08),0xaedddc)
  }
  m.faceForward()
  return m.build()
}

// Triangulate the plate in three convex regions. Stitching each boundary
// to its inner circle leaves a real open bore instead of a painted dot.
function half(poly:Loop,axis:0|2,sign:number):Loop {
  const result:Loop = []
  for(let i=0;i<poly.length;i++) {
    const a=poly[i], b=poly[(i+1)%poly.length]
    const inside = a[axis]*sign>=0
    if(inside) result.push(a)
    if(inside !== (b[axis]*sign>=0)) {
      const t=a[axis]/(a[axis]-b[axis])
      result.push([a[0]+(b[0]-a[0])*t,a[1],a[2]+(b[2]-a[2])*t])
    }
  }
  return result
}

export function plateMesh(centres: {x:number,z:number}[]): RenderMesh {
  const m = new Surface()
  const top=rounded(0,.57,0,16.05,17.95,1.4)
  const mid=rounded(0,.37,0,16.45,18.35,1.6)
  const low=rounded(0,.085,0,16.45,18.35,1.6)
  m.band(top,mid,EDGE,.48,0xa1b9ca)
  m.band(mid,low,0x788d9c,.35,BASE)
  m.band(low,rounded(0,.02,0,16.2,18.1,1.475),BASE)
  const left=half(top,0,-1)
  const regions=[half(left,2,-1),half(top,0,1),half(left,2,1)]
  regions.forEach((poly,i) => {
    const outer:Loop=[], inner:Loop=[]
    const {x,z}=centres[i]
    poly.forEach((a,j) => {
      const b=poly[(j+1)%poly.length]
      const count=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/.42)
      for(let k=0;k<count;k++) {
        const u=a[0]+(b[0]-a[0])*k/count, v=a[2]+(b[2]-a[2])*k/count
        const scale=1.08/Math.hypot(u-x,v-z)
        inner.push([x+(u-x)*scale,.57,z+(v-z)*scale])
        outer.push([u,.57,v])
      }
    })
    m.band(inner,outer,0x688397,0,0x8ca7b6)
  })
  const rim=(inset:number) => rounded(0,.58,0,15.41-inset,17.31-inset,1.08-inset/2)
  m.band(rim(.14),rim(0),0x5d798b)
  m.band(rim(.24),rim(.14),0xbcd3de)
  for(let i=0;i<3;i++) m.face(rounded(5.7-i*.56,.588,7.33,.21,1.14,.1),0x58718a)
  return m.build()
}

export function socketMesh(): RenderMesh {
  const m = new Surface()
  const r = (y:number,radius:number) => ring(0,y,0,radius)
  m.face(r(.03,.68),0x142438)
  m.band(r(.03,.68),r(.46,.68),0x1a2e44,.75,0x3d5569)
  m.band(r(.46,.68),r(.65,.88),0x46627b,.75,0x93adbc)
  m.band(r(.65,.88),r(.65,1.16),STEEL,.4,EDGE)
  m.band(r(.65,1.16),r(.57,1.31),BASE,.35)
  m.band(r(.584,1.32),r(.584,1.4),0x506c80)
  return m.build()
}

export function screwMesh(): RenderMesh {
  const m = new Surface()
  const r = (y:number,radius:number) => ring(0,y,0,radius)
  const slot = (y:number,h:number,w:number):Loop => r(y,1).map(([x,,z]):V => {
    const radius=Math.min(h/Math.max(Math.abs(z),.001),w/Math.max(Math.abs(x),.001))
    return [x*radius,y,z*radius]
  })
  m.face(slot(.18,.177,.69),RECESS)
  m.band(slot(.18,.177,.69),slot(.315,.177,.69),0x24374d,.62,0x263c55)
  m.band(slot(.315,.177,.69),slot(.36,.227,.74),0x627584,.7)
  m.band(slot(.36,.227,.74),r(.36,.86),0xeaf3f8,.17,0xcadfea)
  m.band(r(.36,.86), r(.23,1),EDGE,.42)
  m.band(r(.23,1),r(-.23,1),0x91aab8,.85,0x536e82)
  m.band(r(-.23,1),r(-.34,.88),STEEL,.56)
  m.band(r(-.34,.88),r(-.34,.44),BASE)
  m.band(r(-.34,.44),r(-1.35,.44),STEEL,.6,BASE)
  m.face(r(-1.35,.44).reverse(),BASE)
  const thread=(radius:number,offset:number):Loop => {
    const points:Loop=[]
    for(let i=0;i<=128;i++) {
      const t=i*TAU/32
      points.push([radius*Math.cos(t),-.36-.2*i/32-offset,radius*Math.sin(t)])
    }
    return points
  }
  const crest=thread(.54,.075)
  m.band(thread(.44,0),crest,STEEL,.6,EDGE,false)
  m.band(crest,thread(.44,.158),BASE,.5,RECESS,false)
  return m.build()
}

export function cueMesh(id:number,level:number): RenderMesh {
  const s = new Surface()
  const sides = [56,3,4,56][id]
  const outer = [2,2.32,2.75,1.85][id]
  const angle = [0,-Math.PI/2,-Math.PI/4,0][id]
  const width = [0,.095,.18,.32][level] * (id===1 ? 1.35 : 1)
  const loop = (radius:number,y=0) => ring(0,y,0,radius,sides,angle)
  const tone = id===3 ? 0xe7faff : palette[id]
  const ink = level===1 ? [0x379ca7,0xab8640,0x8769ad][id] : tone
  s.band(loop(outer-width-.064,-.035),loop(outer-width),RECESS)
  s.band(loop(outer-width),loop(outer),ink)
  s.band(loop(outer),loop(outer+.052,-.04),RECESS)
  s.band(loop(outer,-.04),loop(outer,-width*.63),ink)
  return s.build()
}

// A narrow contact patch grounds the tip against the rubber mat.
export function footprintMesh(): RenderMesh {
  const s = new Surface()
  s.face(ring(0,0,0,.5),0x162f42)
  s.band(ring(0,0,0,.5),ring(0,0,0,1.18),0x1a3246,0,0x34566b)
  return s.build()
}

export function arrowMesh(): RenderMesh {
  const m = new Surface()
  m.face([[-.68,0,-.67],[.86,0,0],[-.68,0,.67]],0xfff7ca)
  return m.build()
}

export function draw(parent: SceneObject, name: string, mesh: RenderMesh,
                     material: Material, offset: vec3): SceneObject {
  const obj = global.scene.createSceneObject(name)
  obj.setParent(parent)
  obj.getTransform().setLocalPosition(offset)
  const visual = obj.createComponent("Component.RenderMeshVisual")
  visual.mesh = mesh
  visual.mainMaterial = material
  return obj
}
