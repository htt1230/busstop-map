import * as T from '../../three.module.min.js'
import {dist,mix2} from '../../alignment.js'

// Index original segments, retaining path and abscissa for tracing a corner.
function index(lines) {
  const cells=new Map()
  for(const points of lines) {
    const chain=[0], path={points,chain}
    for(let i=1;i<points.length;i++) {
      const a=points[i-1], b=points[i], length=dist(a,b)
      chain.push(chain.at(-1)+length)
      if(!length) continue
      const segment={a,b,length,path,i}
      for(let x=Math.floor((Math.min(a[0],b[0])-18)/32);x<=Math.floor((Math.max(a[0],b[0])+18)/32);x++)
        for(let z=Math.floor((Math.min(a[1],b[1])-18)/32);z<=Math.floor((Math.max(a[1],b[1])+18)/32);z++){
          const key=x+','+z
          if(!cells.has(key)) cells.set(key,[])
          cells.get(key).push(segment)
        }
    }
  }
  return ({p:[x,z],tangent:[dx,dz]},side,min,max)=>{
    let hit
    for(const {a,b,length,path,i} of cells.get(Math.floor(x/32)+','+Math.floor(z/32))??[]){
      const u=b[0]-a[0],v=b[1]-a[1],den=dx*u+dz*v
      if(Math.abs(den)<length*.72) continue
      const t=((x-a[0])*dx+(z-a[1])*dz)/den
      if(t<0||t>1) continue
      const d=side*((a[1]+v*t-z)*dx-(a[0]+u*t-x)*dz)
      if(d>=min&&d<=max&&(!hit||hit.d>d)) hit={d,path,s:path.chain[i-1]+t*length}
    }
    return hit
  }
}

export function boundaries(data){
  const edge=index(data.edge),walk=index(data.walk)
  const manualEdge=index(data.manualEdge??[]),manualWalk=index(data.manualWalk??[])
  return (frame,side,expected)=>{
    const chosenOuter=manualEdge(frame,side,.45,expected+5)
    const outer=chosenOuter??edge(frame,side,Math.max(1.4,expected-3),expected+3)
    if(!outer) return
    const chosenInner=manualWalk(frame,side,.35,outer.d-.03)
    const inner=chosenInner??walk(frame,side,Math.max(1.35,outer.d-5),outer.d-.10)??outer
    return {inner,outer,manual:!!(chosenOuter||chosenInner)}
  }
}

// Traverse only connected source vertices. Never bridge separate source paths.
export function trace(a,b){
  if(!a||!b||a.path!==b.path) return
  const {points,chain}=a.path, L=chain.at(-1)
  let delta=b.s-a.s
  if(dist(points[0],points.at(-1))<1e-6 && Math.abs(delta)>L/2) delta-=Math.sign(delta)*L
  if(Math.abs(delta)>40||Math.abs(delta)<.01) return
  return t=>{
    let s=a.s+delta*t
    if(s<0) s+=L
    if(s>L) s-=L
    let lo=0,hi=chain.length-1
    while(hi-lo>1){
      const j=(lo+hi)>>1
      if(chain[j]<s) lo=j
      else hi=j
    }
    return mix2(points[lo],points[hi],(s-chain[lo])/(chain[hi]-chain[lo]))
  }
}

// Keep existing junction mouths fixed. Accept only continuous paired observations.
export function fitVerge(sample,from,to,query,sign=1){
  if(!query) return sample
  const rows=[]
  for(let i=0;i<=Math.ceil(to-from);i++){
    const s=Math.min(to,from+i), {frame,points}=sample(s)
    const offsets=[-1,1].map((side,j)=>{
      const hit=query(frame,side*sign,dist(frame.p,points[j+2]))
      if(!hit||hit.inner===hit.outer) return
      const result=[hit.inner,hit.outer].map((h,n)=>{
        const p=frame.offset(side*sign*h.d), q=points[j+2*n]
        return [p[0]-q[0],p[1]-q[1]]
      })
      if(result.every(v=>Math.hypot(...v)<1.6)) return result
    })
    rows.push(offsets)
  }
  for(const j of [0,1]){
    let start=0
    for(let i=0;i<=rows.length;i++){
      const a=rows[i-1]?.[j], b=rows[i]?.[j]
      if(a&&b&&a.every((v,n)=>dist(v,b[n])<.22)) continue
      for(let k=start;k<i;k++){
        const w=Math.min(1,(k-start)/10,(i-1-k)/10)
        if(rows[k][j]) rows[k][j]=rows[k][j].map(v=>v.map(x=>x*w))
      }
      start=i
    }
  }
  return s=>{
    const result=sample(s)
    if(s<=from||s>=to) return result
    const i=Math.floor(s-from),t=(s-from-i)/Math.min(1,to-from-i)
    result.points=result.points.map((p,n)=>{
      const offset=k=>rows[k]?.[n%2]?.[n>>1]??[0,0]
      const d=mix2(offset(i),offset(i+1),t)
      return [p[0]+d[0],p[1]+d[1]]
    })
    return result
  }
}

export function blocks({buildings,height}){
  const ring=points=>points.slice(0,-1).map(([x,z])=>new T.Vector2(x,-z))
  const shapes=buildings.map(([outline,...holes])=>{
    const shape=new T.Shape(ring(outline))
    shape.holes=holes.map(h=>new T.Path(ring(h)))
    return shape
  })
  const geometry=new T.ExtrudeGeometry(shapes,{depth:height,bevelEnabled:false})
  geometry.rotateX(-Math.PI/2)
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0xd7d1c5,roughness:.92}))
  mesh.name='building'
  mesh.castShadow=mesh.receiveShadow=true
  return mesh
}
