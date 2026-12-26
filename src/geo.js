// Local tangent plane around the stop. X east, Z south, metres.
const lon0=141.38004444, lat0=43.06555722
export const local=([lon,lat])=>[(lon-lon0)*81400,(lat0-lat)*111100]
export const geo=([x,z])=>[lon0+x/81400,lat0-z/111100]
export const bearing=([x,z],[u,v])=>(Math.atan2(u-x,z-v)*180/Math.PI+360)%360
export const distance=([x,z],[u,v])=>Math.hypot(x-u,z-v)
