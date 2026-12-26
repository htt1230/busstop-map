import {buildMeadow} from "./src/generators/meadow.js"
import {geo} from "./src/geo.js"
import * as T from './three.module.min.js'
import {buildRoads} from './src/generators/roads.js'
import {boundaries,blocks} from './src/generators/fgd.js'
import {Layer} from './model.js'
import {polygonTriangles} from './src/generators/ground.js'
import {materials} from './materials.js'
import {atmosphere,presets} from './atmosphere.js'
import {ssao} from './ssao.js'
import {busStop} from './stop.js'
import {at,route,stop} from './route.js'

const $=s=>document.querySelector(s)
  async function get(url) {
    const r=await fetch(url,{signal:AbortSignal.timeout(30000)})
    if(!r.ok) throw Error(url.pathname+' HTTP '+r.status)
    return r.json()
  }
const [data,base,fgd]=await Promise.all(['environment','roads','fgd'].map(name=>get(new URL('./data/'+name+'.json',import.meta.url))))
// Optional low-power mode for software WebGL. Keep the default renderer unchanged.
const lite=new URLSearchParams(location.search).has("lite")
if(lite){data.display.ao=false;data.weather.simple=true;data.weather.speed=0}
const scene = new T.Scene()
const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
const canvas = renderer.domElement
const host = $('main')
host.append(canvas)
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.type = T.PCFShadowMap
renderer.shadowMap.autoUpdate = false
scene.background = new T.Color(0x383f48)
const sun = new T.DirectionalLight(0xfff4df, 2.28)
sun.castShadow = true
Object.assign(sun.shadow.camera, { left: -26, right: 26, bottom: -26, top: 26, near: 1, far: 135 })
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.normalBias = 0.012
sun.shadow.bias = -0.00005
scene.add(sun)
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05

const plane = new T.Mesh(new T.PlaneGeometry(10000, 10000), new T.MeshStandardMaterial({ color: 0x777e80 }))
plane.rotation.x = -Math.PI / 2
plane.position.y = -0.44
renderer.shadowMap.enabled=data.display.shadow
scene.add(plane)
const mats=await materials(data)
const roads=buildRoads(base,mats,{curb:data.curb,boundaries:boundaries(fgd)})
const buildings=blocks(fgd)
base.boundary=[[-180,-130],[140,-130],[140,125],[-180,125]].map(geo)
const meadow=buildMeadow(base,roads,mats,-.006,buildings)
mats.meadow=meadow.getObjectByName("meadow")?.material
scene.add(roads,buildings,meadow,busStop(data.curb.walk))
const median=new Layer()
for(const tri of polygonTriangles([fgd.median]))
  median.triangle(...tri.map(([x,z])=>[x,.18,z]))
fgd.median.slice(1).forEach(([x,z],i)=>{
  const [a,b]=fgd.median[i]
  median.quad([a,0,b],[x,0,z],[x,.18,z],[a,.18,b])
})
scene.add(median.mesh('median',mats.concrete))
const sky=atmosphere(renderer,scene,data,mats,sun,plane,null,()=>{})
const ao=ssao(renderer)
const camera=new T.PerspectiveCamera(47,1,.08,1600)
const target=new T.Vector3()
let radius,yaw,pitch,dirty=true
function resize(){
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  dirty=true
}
window.onresize=resize
resize()
function front(){
  const [x,z]=at(-1.65,0)
  target.set(x,1.3,z)
  radius=Math.max(8,6.6/camera.aspect)
  yaw=-.59;pitch=.21;dirty=true
}
$('#front').onclick=front
$('#wide').onclick=()=>{
  target.set(-24,0,4);radius=Math.max(230,210/camera.aspect);pitch=1.32;yaw=-.58;dirty=true
}
front()
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
canvas.onpointermove=e=>{
  if(!canvas.hasPointerCapture(e.pointerId))return
  yaw-=e.movementX*.006
  pitch=T.MathUtils.clamp(pitch+e.movementY*.006,.025,1.56)
  dirty=true
}
canvas.onwheel=e=>{
  radius=T.MathUtils.clamp(radius*Math.exp(e.deltaY*.001),2,460)
  dirty=true
}
const preview=new T.Group()
scene.add(preview)
preview.visible=false
const line=new T.MeshBasicMaterial({color:0x00edee})
for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i]
  const part=new T.Mesh(new T.BoxGeometry(.38,.025,Math.hypot(b.x-a.x,b.z-a.z)),line)
  part.position.set((a.x+b.x)/2,.05,(a.z+b.z)/2)
  part.rotation.y=Math.atan2(b.x-a.x,b.z-a.z)
  preview.add(part)
}
const marker=new T.Mesh(new T.CylinderGeometry(1,1,.09,32),new T.MeshBasicMaterial({color:0xff8326}))
marker.position.set(stop.x,.08,stop.z)
preview.add(marker)
$('#path').onclick=e=>{
  preview.visible=!preview.visible
  e.target.setAttribute('aria-pressed',preview.visible)
  dirty=true
}
$('#preset').selectedIndex=data.weather.preset
$('#preset').onchange=e=>{
  const preset=e.target.selectedIndex
  const [coverage,density,base,depth,kind]=presets[preset]
  Object.assign(data.weather,{preset,coverage,density,base,depth,kind})
  dirty=true
}
for(const key of ['date','time']) $('#'+key).onchange=e=>{
  if(!e.target.value||!e.target.validity.valid)return
  data.clock[key]=e.target.value
  sky.setTime()
  dirty=true
}
let last=performance.now()
function frame(now){
  const dt=Math.min(.1,(now-last)/1000)
  last=now
  if(!sky.update(dt,dirty)&&!dirty)return
  dirty=false
  camera.position.setFromSphericalCoords(radius,Math.PI/2-pitch,yaw).add(target)
  camera.lookAt(target)
  scene.fog.density=sky.fogDensity*Math.min(1,23/radius)
  if(data.display.ao&&ao)ao(scene,camera)
  else renderer.render(scene,camera)
  // Future bus controller: advance by dt along route and pause at dwellSeconds.
}
frame(last)
$('#loading').remove()
renderer.setAnimationLoop(frame)
