// X east, Z south. s follows the kerb toward Higashibashi, d points into the road.
export const heading = Math.atan2(-.8735,.487)
export const pole = [-4.45,0]
export function at(s,d) {
  return [pole[0]+.487*s-.8735*d, pole[1]+.8735*s+.487*d]
}
// Vehicle reference point = front door longitudinal station, on vehicle centreline.
const waypoint = ([x,z], dwellSeconds=0) => ({x,y:0,z,dwellSeconds})
export const stop = waypoint(at(0,2.45),12)
export const route = [
  waypoint([-112,-24]), waypoint([-72,-35]), waypoint([-54,-37]),
  waypoint([-43,-36]), waypoint([-33,-31]),
  waypoint(at(-25,3)), waypoint(at(-12,2.7)),
  stop,
  waypoint(at(12,2.7)), waypoint(at(60,3)), waypoint(at(100,3))
]
