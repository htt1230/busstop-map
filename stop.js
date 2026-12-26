import * as T from './three.module.min.js'
import {pole,heading} from './route.js'

export function busStop(height) {
  const group=new T.Group()
  group.position.set(pole[0],height,pole[1])
  group.rotation.y=heading
  const metal=new T.MeshStandardMaterial({color:0x263841,metalness:.52,roughness:.42})
  const red=new T.MeshStandardMaterial({color:0xc92625})
  const glass=new T.MeshPhysicalMaterial({color:0x8dbecb,transparent:true,opacity:.27,roughness:.2})
  function box(x,y,z,w,h,d,mat=metal) {
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat)
    mesh.position.set(x,y,z)
    mesh.castShadow=mat!==glass
    mesh.receiveShadow=true
    group.add(mesh)
  }
  for(const x of [-4.6,-2.75,-.9]){
    box(x,1.17,-1.53,.085,2.34,.085)
    box(x,2.29,-.89,.08,.1,1.65)
  }
  box(-2.75,1.24,-1.55,3.7,2,.035,glass)
  box(-2.75,2.39,-.88,4.18,.12,1.94)
  box(-2.75,2.39,.095,4.18,.068,.02,red)
  for(const x of [-3.6,-1.9]) box(x,.22,-1,.1,.44,.43)
  const wood=new T.MeshStandardMaterial({color:0xb86a36})
  for(let i=0;i<4;i++) box(-2.75,.46,-1.22+i*.14,2.45,.065,.12,wood)
  box(0,.08,0,.44,.16,.44)
  box(0,1.2,0,.082,2.4,.082)
  box(0,2.18,0,1.18,.78,.1,red)
  box(0,1.18,0,.52,.76,.1)
  function panel(w,h,y,paint) {
    const c=document.createElement('canvas')
    c.width=1024;c.height=Math.round(1024*h/w)
    const ctx=c.getContext('2d')
    ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height)
    ctx.textAlign='center'
    paint(ctx)
    const map=new T.CanvasTexture(c)
    map.colorSpace=T.SRGBColorSpace
    box(0,y,.055,w,h,.008,new T.MeshStandardMaterial({map}))
  }
  panel(1.12,.72,2.18,c=>{
    c.fillStyle='#bd2029';c.fillRect(0,0,1024,158)
    c.fillStyle='white';c.font='bold 83px sans-serif';c.fillText('北海道中央バス',512,110)
    c.fillStyle='#142635';c.font='bold 119px sans-serif';c.fillText('北3条東13丁目',512,348)
    c.font='52px sans-serif';c.fillText('Kita 3-jo Higashi 13-chome',512,430)
    c.fillStyle='#bd2029';c.font='bold 96px sans-serif';c.fillText('豊畑方面 →',512,586)
  })
  panel(.47,.7,1.18,c=>{
    c.fillStyle='#243f53';c.font='bold 105px sans-serif';c.fillText('東6　札苗線',512,155)
    c.fillStyle='#ba2525';c.fillRect(50,220,924,95)
    c.fillStyle='#84929c'
    for(let i=0;i<16;i++) c.fillRect(50,350+i*68,924,9)
    for(let i=0;i<4;i++) c.fillRect(180+i*245,330,8,1040)
  })
  return group
}
