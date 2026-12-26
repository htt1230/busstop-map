import {buildRoads} from './src/generators/roads.js'
import {boundaries} from './src/generators/fgd.js'
import {route,pole,at} from './route.js'
import {surface} from './src/generators/ground.js'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {Vector2} from './three.module.min.js'
const require=createRequire(import.meta.url)
const fgd=require('./data/fgd.json')
const roads=buildRoads(require('./data/roads.json'),{},{curb:require('./data/environment.json').curb,boundaries:boundaries(fgd)})
const r=surface(roads,n=>n==='road'),w=surface(roads,n=>n==='walk')
for(const p of [pole,...[-4.6,-2.75,-.9].map(s=>at(s,-1.53))]) assert(w.at(...p)>0,String(p))
const median=fgd.median.map(([x,z])=>new Vector2(x,z))
for(let i=1;i<route.length;i++){
 const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)
 for(let s=0;s<=Math.ceil(len*4);s++){
  for(const d of [0,-1.25,1.25]){
   const t=s/Math.ceil(len*4),x=a.x+t*dx+d*dz/len,z=a.z+t*dz-d*dx/len
   assert(r.at(x,z)!=null,'off road '+[i,x,z])
   let inside=false
   for(let j=1;j<median.length;j++){
    const u=median[j-1],v=median[j]
    if((u.y>z)!==(v.y>z)&&x<u.x+(v.x-u.x)*(z-u.y)/(v.y-u.y))inside=!inside
   }
   assert(!inside,'median '+[i,x,z])
  }
 }
}
console.log('OK')
